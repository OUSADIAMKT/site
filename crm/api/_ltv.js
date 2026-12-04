// Ponte entre a venda da HeroSpark e o LTV (pedido, pagamento, matrícula).
//
// As regras de verdade moram no banco (`crm_registrar_venda`,
// `crm_registrar_estorno`, em banco/05-ltv.sql): idempotentes, numa transação,
// com a recusa de contato mesclado/anonimizado. Este arquivo só chama.
//
// NENHUMA função aqui lança. O funil (negócio ganho/perdido) é o que a equipe
// vê e o que já funcionava antes do LTV; um tropeço no registro financeiro não
// pode derrubá-lo nem fazer a HeroSpark reenviar a venda. O erro volta no
// retorno, quem chama grava como "LTV: ..." no evento, e
// scripts/reprocessar-ltv.js refaz depois (as duas funções do banco aceitam
// repetição).

/** Mensagem do erro do PostgREST/rede, em uma linha curta. */
function mensagem(e) {
  return String(e?.message || e || "erro desconhecido").replace(/\s+/g, " ").slice(0, 300);
}

/**
 * A turma em que a venda matricula: a única turma ainda não encerrada do
 * produto. Zero ou mais de uma = não adivinha, devolve null e a venda entra
 * no LTV sem matrícula (a equipe matricula na turma certa pelo painel).
 */
export async function turmaAbertaDoProduto(sb, clienteId, produtoId) {
  if (!produtoId) return null;
  const { data, error } = await sb.from("crm_turmas").select("id")
    .eq("cliente_id", clienteId).eq("produto_id", produtoId)
    .in("status", ["planejada", "em_andamento"]).limit(2);
  if (error) return null;
  return data?.length === 1 ? data[0].id : null;
}

/**
 * Venda aprovada -> pedido pago (+ item, + matrícula). Devolve
 * `{ ok: true, pedido_id }` ou `{ ok: false, erro }`.
 *
 * `venda` = { contato_id, negocio_id, produto_id, valor, plataforma,
 *             id_externo, pago_em, ator }
 */
export async function registrarVendaNoLtv(sb, clienteId, venda) {
  try {
    if (!venda.contato_id) return { ok: false, erro: "negócio sem contato" };
    if (!venda.id_externo) return { ok: false, erro: "venda sem identificador da transação" };
    // `null >= 0` é verdadeiro em JS, por isso o tipo é conferido à parte:
    // valor desconhecido não vira receita zero.
    if (typeof venda.valor !== "number" || !Number.isFinite(venda.valor) || venda.valor < 0) {
      return { ok: false, erro: "venda sem valor" };
    }

    const turma = await turmaAbertaDoProduto(sb, clienteId, venda.produto_id);
    const { data, error } = await sb.rpc("crm_registrar_venda", {
      p_cliente: clienteId,
      p_contato: venda.contato_id,
      p_valor: venda.valor,
      p_plataforma: venda.plataforma || "herospark",
      p_id_externo: venda.id_externo,
      p_produto: venda.produto_id || null,
      p_pago_em: venda.pago_em || new Date().toISOString(),
      p_turma: turma,
      p_negocio: venda.negocio_id || null,
      p_ator: venda.ator || null,
    });
    if (error) return { ok: false, erro: mensagem(error) };
    return { ok: true, pedido_id: data || null, turma_id: turma };
  } catch (e) {
    return { ok: false, erro: mensagem(e) };
  }
}

/**
 * Reembolso -> estorna o que foi pago e cancela a matrícula ativa. Devolve
 * `{ ok: true, pedido_id }`; `pedido_id` nulo = a venda nunca entrou no LTV
 * (anterior a ele), o que não é erro.
 */
export async function registrarEstornoNoLtv(sb, clienteId, { plataforma, id_externo, em, ator }) {
  try {
    if (!id_externo) return { ok: true, pedido_id: null };
    const { data, error } = await sb.rpc("crm_registrar_estorno", {
      p_cliente: clienteId,
      p_plataforma: plataforma || "herospark",
      p_id_externo: id_externo,
      p_em: em || new Date().toISOString(),
      p_ator: ator || null,
    });
    if (error) return { ok: false, erro: mensagem(error) };
    return { ok: true, pedido_id: data || null };
  } catch (e) {
    return { ok: false, erro: mensagem(e) };
  }
}

/** Marca de erro que o reprocessamento procura em `vendas_eventos.erro`. */
export const PREFIXO_ERRO = "LTV: ";
export const textoErro = (erro) => `${PREFIXO_ERRO}${erro}`;

/**
 * Refaz o registro no LTV dos eventos que falharam nele (erro "LTV: ...").
 * Só toca no LTV e na coluna `erro`: o funil não se mexe de novo. Como as duas
 * funções do banco são idempotentes, rodar de novo nunca duplica.
 *
 * Sem `confirmar`, só devolve o que faria. Cada item: { id, status, ok, erro?,
 * pedido_id? }.
 */
export async function refazerLtv(sb, { confirmar = false, limite = 500 } = {}) {
  const { data, error } = await sb.from("vendas_eventos")
    .select("id, cliente_id, fonte, estado, status_venda, id_externo, valor, produto_id, negocio_id, recebido_em, erro")
    .like("erro", `${PREFIXO_ERRO}%`)
    .in("status_venda", ["aprovada", "reembolsada"])
    .order("recebido_em")
    .limit(limite);
  if (error) throw new Error(error.message);

  const saida = [];
  for (const ev of data || []) {
    const item = { id: ev.id, status: ev.status_venda, erro_anterior: ev.erro };
    saida.push(item);
    if (!confirmar) continue;

    let r;
    if (ev.status_venda === "reembolsada") {
      r = await registrarEstornoNoLtv(sb, ev.cliente_id, {
        plataforma: ev.fonte, id_externo: ev.id_externo, em: ev.recebido_em, ator: "reprocessamento",
      });
    } else {
      const { data: negocio } = ev.negocio_id
        ? await sb.from("crm_negocios").select("id, contato_id").eq("id", ev.negocio_id).maybeSingle()
        : { data: null };
      r = await registrarVendaNoLtv(sb, ev.cliente_id, {
        contato_id: negocio?.contato_id || null, negocio_id: negocio?.id || null,
        produto_id: ev.produto_id || null, valor: ev.valor === null || ev.valor === undefined ? null : Number(ev.valor),
        plataforma: ev.fonte, id_externo: ev.id_externo, pago_em: ev.recebido_em, ator: "reprocessamento",
      });
    }
    item.ok = r.ok;
    if (r.ok) {
      item.pedido_id = r.pedido_id || null;
      await sb.from("vendas_eventos").update({ erro: null }).eq("id", ev.id);
    } else {
      item.erro = r.erro;
      await sb.from("vendas_eventos").update({ erro: textoErro(r.erro) }).eq("id", ev.id);
    }
  }
  return saida;
}
