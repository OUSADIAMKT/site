// Turmas: onde as matrículas acontecem.
//
// Sem turma cadastrada a venda entra no LTV mas não vira matrícula
// (api/_ltv.js só matricula quando o produto tem exatamente UMA turma ainda não
// encerrada). Esta tela é como se cria essa turma.
//
// Nada aqui apaga turma: com matrícula, nota de NPS e pedido apontando para ela,
// o caminho é cancelar ou concluir. Concluir passa pela função do banco, que
// conclui junto as matrículas ativas (quem estava cursando vira ex-aluno).

export const STATUS_TURMA = ["planejada", "em_andamento", "concluida", "cancelada"];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

function ok(r) {
  if (r.error) throw new Error(r.error.message);
  return r.data || [];
}

function data(valor, nome) {
  if (valor === undefined) return undefined;
  if (valor === null || valor === "") return null;
  const v = String(valor).slice(0, 10);
  if (!DATA.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) throw new Error(`${nome} inválida.`);
  return v;
}

/** As turmas da empresa, com os números de cada uma, e os produtos para o formulário. */
export async function listarTurmas(sb, clienteId) {
  const [turmas, resumo, produtos] = await Promise.all([
    sb.from("crm_turmas").select("id, produto_id, nome, inicio, fim, status, criado_em")
      .eq("cliente_id", clienteId).order("criado_em", { ascending: false }).limit(300),
    sb.from("crm_turma_resumo").select("turma_id, ativas, concluidas, saidas, respostas_nps, nota_media, nps")
      .eq("cliente_id", clienteId),
    sb.from("crm_produtos").select("id, nome, tipo, ativo").eq("cliente_id", clienteId).order("nome"),
  ]);
  const numeros = new Map(ok(resumo).map((r) => [r.turma_id, r]));
  const prods = ok(produtos);
  const nomeProduto = new Map(prods.map((p) => [p.id, p.nome]));

  return {
    turmas: ok(turmas).map((t) => {
      const n = numeros.get(t.id) || {};
      return {
        ...t,
        produto: nomeProduto.get(t.produto_id) || null,
        ativas: Number(n.ativas || 0),
        concluidas: Number(n.concluidas || 0),
        saidas: Number(n.saidas || 0),
        respostas_nps: Number(n.respostas_nps || 0),
        nota_media: n.nota_media === null || n.nota_media === undefined ? null : Number(n.nota_media),
        nps: n.nps === null || n.nps === undefined ? null : Number(n.nps),
      };
    }),
    produtos: prods,
  };
}

/** Quem está (ou esteve) numa turma, com a nota de NPS de cada um. */
export async function alunosDaTurma(sb, clienteId, turmaId) {
  if (!UUID.test(String(turmaId || ""))) return null;
  const { data: turma, error } = await sb.from("crm_turmas")
    .select("id, produto_id, nome, inicio, fim, status")
    .eq("cliente_id", clienteId).eq("id", turmaId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!turma) return null;

  const matriculas = ok(await sb.from("crm_matriculas")
    .select("id, contato_id, status, criado_em, concluida_em, pedido_item_id")
    .eq("cliente_id", clienteId).eq("turma_id", turmaId)
    .order("criado_em", { ascending: false }).limit(300));

  const ids = matriculas.map((m) => m.contato_id);
  const contatos = new Map();
  const nps = new Map();
  const progresso = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const faixa = ids.slice(i, i + 100);
    const [c, n] = await Promise.all([
      sb.from("contatos").select("id, nome, telefone_e164, anonimizado_em").eq("cliente_id", clienteId).in("id", faixa),
      sb.from("crm_nps").select("contato_id, nota, comentario").eq("cliente_id", clienteId).eq("turma_id", turmaId).in("contato_id", faixa),
    ]);
    for (const x of ok(c)) contatos.set(x.id, x);
    for (const x of ok(n)) nps.set(x.contato_id, x);
  }
  const mids = matriculas.map((m) => m.id);
  for (let i = 0; i < mids.length; i += 100) {
    const p = await sb.from("crm_progresso").select("matricula_id, percentual")
      .eq("cliente_id", clienteId).in("matricula_id", mids.slice(i, i + 100));
    for (const x of ok(p)) progresso.set(x.matricula_id, Number(x.percentual));
  }

  return {
    turma,
    alunos: matriculas.map((m) => ({
      matricula_id: m.id, contato_id: m.contato_id,
      nome: contatos.get(m.contato_id)?.nome || null,
      telefone_e164: contatos.get(m.contato_id)?.anonimizado_em ? null : contatos.get(m.contato_id)?.telefone_e164 || null,
      anonimizado: !!contatos.get(m.contato_id)?.anonimizado_em,
      status: m.status, criado_em: m.criado_em, concluida_em: m.concluida_em,
      origem: m.pedido_item_id ? "compra" : "manual",
      progresso: progresso.has(m.id) ? progresso.get(m.id) : null,
      nps: nps.has(m.contato_id) ? nps.get(m.contato_id).nota : null,
    })),
  };
}

/**
 * Cria ou edita uma turma. O produto não muda depois de criada: matrícula,
 * item de pedido e NPS já apontam para a turma dentro dele.
 */
export async function salvarTurma(sb, clienteId, corpo) {
  const nome = String(corpo.nome ?? "").trim().slice(0, 120);
  if ((!corpo.id || corpo.nome !== undefined) && !nome) throw new Error("Dê um nome à turma.");

  const inicio = data(corpo.inicio, "Data de início");
  const fim = data(corpo.fim, "Data de fim");
  if (corpo.status !== undefined && !STATUS_TURMA.includes(corpo.status)) throw new Error("Estado da turma inválido.");

  if (!corpo.id) {
    if (!UUID.test(String(corpo.produto_id || ""))) throw new Error("Escolha o produto da turma.");
    const { data: produto } = await sb.from("crm_produtos").select("id").eq("cliente_id", clienteId).eq("id", corpo.produto_id).maybeSingle();
    if (!produto) throw new Error("Produto não encontrado.");
    if (corpo.status === "concluida") throw new Error("Uma turma nasce planejada ou em andamento; conclua depois, pelo botão.");
    if (inicio && fim && fim < inicio) throw new Error("O fim da turma é antes do começo.");
    const r = await sb.from("crm_turmas").insert({
      cliente_id: clienteId, produto_id: corpo.produto_id, nome,
      inicio: inicio ?? null, fim: fim ?? null, status: corpo.status || "planejada",
    }).select().single();
    return resultado(r);
  }

  if (!UUID.test(String(corpo.id))) throw new Error("Turma inválida.");
  const { data: atual } = await sb.from("crm_turmas").select("*").eq("cliente_id", clienteId).eq("id", corpo.id).maybeSingle();
  if (!atual) throw new Error("Turma não encontrada.");
  if (atual.status === "concluida" || atual.status === "cancelada") {
    // Corrigir nome e datas de turma antiga pode; reabrir não: matrícula já foi concluída ou cancelada.
    if (corpo.status !== undefined && corpo.status !== atual.status) throw new Error("Turma encerrada não reabre.");
  }
  if (corpo.status === "concluida" && atual.status !== "concluida") {
    throw new Error("Para concluir a turma use o botão Concluir, que conclui também os alunos.");
  }
  if (corpo.status === "cancelada" && atual.status !== "cancelada") {
    const { data: ativas } = await sb.from("crm_matriculas").select("id").eq("cliente_id", clienteId)
      .eq("turma_id", corpo.id).eq("status", "ativa").limit(1);
    if (ativas?.length) throw new Error("Há alunos ativos nesta turma. Conclua a turma ou mude as matrículas antes de cancelar.");
  }

  const novoInicio = inicio === undefined ? atual.inicio : inicio;
  const novoFim = fim === undefined ? atual.fim : fim;
  if (novoInicio && novoFim && novoFim < novoInicio) throw new Error("O fim da turma é antes do começo.");

  const linha = {};
  if (corpo.nome !== undefined) linha.nome = nome;
  if (inicio !== undefined) linha.inicio = inicio;
  if (fim !== undefined) linha.fim = fim;
  if (corpo.status !== undefined) linha.status = corpo.status;
  if (!Object.keys(linha).length) return atual;
  const r = await sb.from("crm_turmas").update(linha).eq("cliente_id", clienteId).eq("id", corpo.id).select().single();
  return resultado(r);
}

function resultado(r) {
  if (r.error) {
    if (r.error.code === "23505") throw new Error("Já existe uma turma com esse nome neste produto.");
    throw new Error(r.error.message);
  }
  return r.data;
}

/** Conclui a turma e os alunos que ainda cursavam. Devolve quantos concluíram. */
export async function concluirTurma(sb, clienteId, turmaId, quem) {
  if (!UUID.test(String(turmaId || ""))) throw new Error("Turma inválida.");
  const { data: concluidos, error } = await sb.rpc("crm_concluir_turma", {
    p_cliente: clienteId, p_turma: turmaId, p_ator: quem || null,
  });
  if (error) throw new Error(error.message);
  return { concluidos: Number(concluidos || 0) };
}
