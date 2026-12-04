// A ficha 360 de um contato: o que a Ousadia sabe e pode fazer sobre a relação
// com a pessoa depois do primeiro contato. É o que o banco/05-ltv.sql guarda:
// LTV, papéis (lead, aluno, ex-aluno, cliente, parceiro), consentimentos,
// pedidos e pagamentos, matrículas, NPS, indicação.
//
// Leitura e ação são separadas de propósito:
//
// - `fichaLtv` só lê, em consultas simples (nada de embed do PostgREST), e é
//   chamada à parte da ficha comercial. Se esta falhar, a outra continua.
// - `acaoDaFicha` só chama as funções do banco (`crm_registrar_consentimento`,
//   `crm_matricular`, `crm_mudar_matricula`, `crm_registrar_nps`,
//   `crm_mesclar_contatos`, `crm_anonimizar_contato`). As regras (contato
//   mesclado ou anonimizado é recusado, turma encerrada não matricula) moram
//   lá; aqui só se confere o formato do que veio da tela.

import { chaveTelefone } from "./_telefone.js";

export const FINALIDADES = ["marketing_whatsapp", "marketing_email", "depoimento_publico", "uso_imagem", "perfilamento_ia"];
export const BASES_LEGAIS = ["consentimento", "execucao_contrato", "legitimo_interesse", "obrigacao_legal"];
export const STATUS_MATRICULA = ["ativa", "concluida", "desistente", "cancelada"];

export const ACOES_DA_FICHA = new Set([
  "consentimento", "matricular", "matricula-status", "nps", "mesclar", "anonimizar",
]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function lista(r) {
  if (r.error) throw new Error(r.error.message);
  return r.data || [];
}

const unicos = (xs) => [...new Set(xs.filter(Boolean))];

const dinheiro = (v) => (v === null || v === undefined ? 0 : Number(v));

// ---------------------------------------------------------------------------
// Leitura

/**
 * Tudo o que a ficha mostra, de uma vez. Devolve null se o contato não é da
 * empresa. Contato mesclado ainda abre (para a tela dizer onde ele foi parar).
 */
export async function fichaLtv(sb, clienteId, contatoId) {
  if (!UUID.test(String(contatoId || ""))) return null;

  const { data: contato, error } = await sb.from("contatos")
    .select("id, nome, telefone_e164, mesclado_em_id, anonimizado_em, dor, objetivo, cidade, uf, indicado_por_id, opt_out")
    .eq("id", contatoId).eq("cliente_id", clienteId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!contato) return null;

  const doContato = (tabela, colunas) =>
    sb.from(tabela).select(colunas).eq("cliente_id", clienteId).eq("contato_id", contatoId);

  const [ltv, papeis, jornada, atuais, historico, pedidos, matriculas, nps, indicadoPor, indicou, abertas] = await Promise.all([
    doContato("crm_contato_ltv", "ltv_bruto, ltv_liquido, pedidos_pagos, primeira_compra, ultima_compra").maybeSingle(),
    doContato("crm_contato_papeis", "lead, aluno, ex_aluno, cliente, parceiro").maybeSingle(),
    doContato("crm_jornada", "etapa, motivo, ocorreu_em").order("ocorreu_em", { ascending: false }).limit(30),
    doContato("crm_consentimento_atual", "finalidade, concedido, base_legal, registrado_em"),
    doContato("crm_consentimentos", "id, finalidade, concedido, base_legal, fonte, evidencia, registrado_por, registrado_em")
      .order("registrado_em", { ascending: false }).order("seq", { ascending: false }).limit(30),
    doContato("crm_pedidos", "id, status, total, plataforma, id_externo, negocio_id, criado_em")
      .order("criado_em", { ascending: false }).limit(50),
    doContato("crm_matriculas", "id, turma_id, pedido_item_id, status, criado_em, concluida_em")
      .order("criado_em", { ascending: false }).limit(50),
    doContato("crm_nps", "id, turma_id, nota, comentario, respondido_em").order("respondido_em", { ascending: false }).limit(50),
    contato.indicado_por_id
      ? sb.from("contatos").select("id, nome, telefone_e164").eq("cliente_id", clienteId).eq("id", contato.indicado_por_id).maybeSingle()
      : Promise.resolve({ data: null }),
    sb.from("crm_indicacoes").select("indicado_id, status, criado_em").eq("cliente_id", clienteId).eq("indicador_id", contatoId)
      .order("criado_em", { ascending: false }).limit(50),
    sb.from("crm_turmas").select("id, nome, status, produto_id").eq("cliente_id", clienteId)
      .in("status", ["planejada", "em_andamento"]).order("criado_em", { ascending: false }).limit(100),
  ]);

  for (const r of [ltv, papeis, indicadoPor]) if (r.error) throw new Error(r.error.message);
  const pedidosL = lista(pedidos);
  const matriculasL = lista(matriculas);
  const npsL = lista(nps);
  const indicouL = lista(indicou);
  const abertasL = lista(abertas);

  const pedidoIds = pedidosL.map((p) => p.id);
  const [itens, pagamentos, progresso, quemIndicou] = await Promise.all([
    pedidoIds.length
      ? sb.from("crm_pedido_itens").select("id, pedido_id, produto_id, turma_id, valor").eq("cliente_id", clienteId).in("pedido_id", pedidoIds)
      : { data: [] },
    pedidoIds.length
      ? sb.from("crm_pagamentos").select("id, pedido_id, tipo, valor, taxa, metodo, pago_em").eq("cliente_id", clienteId)
        .in("pedido_id", pedidoIds).order("pago_em")
      : { data: [] },
    matriculasL.length
      ? sb.from("crm_progresso").select("matricula_id, percentual").eq("cliente_id", clienteId).in("matricula_id", matriculasL.map((m) => m.id))
      : { data: [] },
    indicouL.length
      ? sb.from("contatos").select("id, nome, telefone_e164").eq("cliente_id", clienteId).in("id", indicouL.map((i) => i.indicado_id))
      : { data: [] },
  ]);
  const itensL = lista(itens);
  const pagamentosL = lista(pagamentos);

  // Nomes de turma e de produto: uma consulta para cada, com tudo o que a ficha cita.
  const turmaIds = unicos([...matriculasL.map((m) => m.turma_id), ...npsL.map((n) => n.turma_id), ...itensL.map((i) => i.turma_id)]);
  const turmasCitadas = turmaIds.length
    ? lista(await sb.from("crm_turmas").select("id, nome, status, produto_id").eq("cliente_id", clienteId).in("id", turmaIds))
    : [];
  const turmaPorId = new Map([...turmasCitadas, ...abertasL].map((t) => [t.id, t]));
  const produtoIds = unicos([...itensL.map((i) => i.produto_id), ...[...turmaPorId.values()].map((t) => t.produto_id)]);
  const produtos = produtoIds.length
    ? lista(await sb.from("crm_produtos").select("id, nome").eq("cliente_id", clienteId).in("id", produtoIds))
    : [];
  const produtoPorId = new Map(produtos.map((p) => [p.id, p]));
  const progressoPorMatricula = new Map(lista(progresso).map((p) => [p.matricula_id, Number(p.percentual)]));
  const itemPorId = new Map(itensL.map((i) => [i.id, i]));

  const respondeu = new Set(npsL.map((n) => n.turma_id));
  const atual = new Map(lista(atuais).map((a) => [a.finalidade, a]));
  const nomeTurma = (id) => turmaPorId.get(id)?.nome || null;
  const nomeProduto = (turmaId) => produtoPorId.get(turmaPorId.get(turmaId)?.produto_id)?.nome || null;

  const matriculasTela = matriculasL.map((m) => ({
    id: m.id, turma_id: m.turma_id, turma: nomeTurma(m.turma_id), produto: nomeProduto(m.turma_id),
    turma_status: turmaPorId.get(m.turma_id)?.status || null,
    status: m.status, criado_em: m.criado_em, concluida_em: m.concluida_em,
    // Sem item = bolsa ou cortesia, ou matrícula feita à mão.
    origem: m.pedido_item_id && itemPorId.has(m.pedido_item_id) ? "compra" : "manual",
    progresso: progressoPorMatricula.has(m.id) ? progressoPorMatricula.get(m.id) : null,
    sem_nps: ["ativa", "concluida"].includes(m.status) && !respondeu.has(m.turma_id),
  }));
  const jaMatriculado = new Set(matriculasL.filter((m) => ["ativa", "concluida"].includes(m.status)).map((m) => m.turma_id));

  const indicadosPorId = new Map(lista(quemIndicou).map((c) => [c.id, c]));

  return {
    contato: {
      id: contato.id, nome: contato.nome, telefone_e164: contato.telefone_e164,
      dor: contato.dor, objetivo: contato.objetivo, cidade: contato.cidade, uf: contato.uf,
      opt_out: contato.opt_out, anonimizado_em: contato.anonimizado_em,
      mesclado_em_id: contato.mesclado_em_id,
    },
    ltv: ltv.data ? {
      bruto: dinheiro(ltv.data.ltv_bruto), liquido: dinheiro(ltv.data.ltv_liquido),
      pedidos_pagos: Number(ltv.data.pedidos_pagos || 0),
      primeira_compra: ltv.data.primeira_compra, ultima_compra: ltv.data.ultima_compra,
    } : { bruto: 0, liquido: 0, pedidos_pagos: 0, primeira_compra: null, ultima_compra: null },
    // Os papéis que valem hoje, em ordem de importância para quem atende.
    papeis: papeis.data
      ? ["parceiro", "cliente", "aluno", "ex_aluno", "lead"].filter((p) => papeis.data[p])
      : [],
    jornada: lista(jornada),
    consentimentos: FINALIDADES.map((f) => ({
      finalidade: f,
      concedido: atual.has(f) ? atual.get(f).concedido : null, // null = nunca registrado
      base_legal: atual.get(f)?.base_legal || null,
      desde: atual.get(f)?.registrado_em || null,
    })),
    consentimentos_historico: lista(historico),
    pedidos: pedidosL.map((p) => {
      const seus = itensL.filter((i) => i.pedido_id === p.id);
      return {
        id: p.id, status: p.status, total: dinheiro(p.total), plataforma: p.plataforma, id_externo: p.id_externo,
        negocio_id: p.negocio_id, criado_em: p.criado_em,
        // Venda de produto que ainda não está cadastrado entra sem item.
        itens: seus.map((i) => ({
          produto: produtoPorId.get(i.produto_id)?.nome || null, turma: nomeTurma(i.turma_id), valor: dinheiro(i.valor),
        })),
        pagamentos: pagamentosL.filter((g) => g.pedido_id === p.id).map((g) => ({
          tipo: g.tipo, valor: dinheiro(g.valor), taxa: dinheiro(g.taxa), metodo: g.metodo, pago_em: g.pago_em,
        })),
      };
    }),
    matriculas: matriculasTela,
    nps: npsL.map((n) => ({
      id: n.id, turma_id: n.turma_id, turma: nomeTurma(n.turma_id), nota: n.nota,
      comentario: n.comentario, respondido_em: n.respondido_em,
    })),
    // Turmas em que dá para matricular esta pessoa agora.
    turmas_abertas: abertasL.filter((t) => !jaMatriculado.has(t.id)).map((t) => ({
      id: t.id, nome: t.nome, status: t.status, produto: produtoPorId.get(t.produto_id)?.nome || null,
    })),
    indicado_por: indicadoPor.data ? {
      id: indicadoPor.data.id, nome: indicadoPor.data.nome, telefone_e164: indicadoPor.data.telefone_e164,
    } : null,
    indicou: indicouL.map((i) => ({
      id: i.indicado_id, nome: indicadosPorId.get(i.indicado_id)?.nome || null,
      telefone_e164: indicadosPorId.get(i.indicado_id)?.telefone_e164 || null, status: i.status,
    })),
    mesclado_em: contato.mesclado_em_id ? await nomeDe(sb, clienteId, contato.mesclado_em_id) : null,
  };
}

async function nomeDe(sb, clienteId, id) {
  const { data } = await sb.from("contatos").select("id, nome, telefone_e164")
    .eq("cliente_id", clienteId).eq("id", id).maybeSingle();
  return data ? { id: data.id, nome: data.nome, telefone_e164: data.telefone_e164 } : { id, nome: null, telefone_e164: null };
}

/**
 * LTV e papéis de cada contato da lista, para a tabela mostrar quem vale
 * quanto. Nunca estoura: lista sem LTV é melhor que lista nenhuma (e é o que
 * acontece num banco que ainda não recebeu o 05-ltv.sql).
 */
export async function anexarLtv(sb, clienteId, contatos) {
  const ids = (contatos || []).map((c) => c.id);
  if (!ids.length) return contatos;
  try {
    const pedaco = (n) => ids.slice(n, n + 100); // 100 uuids cabem folgados na URL
    const faixas = [];
    for (let i = 0; i < ids.length; i += 100) faixas.push(pedaco(i));
    const respostas = await Promise.all(faixas.map((f) => Promise.all([
      sb.from("crm_contato_ltv").select("contato_id, ltv_liquido, pedidos_pagos").eq("cliente_id", clienteId).in("contato_id", f),
      sb.from("crm_contato_papeis").select("contato_id, lead, aluno, ex_aluno, cliente, parceiro").eq("cliente_id", clienteId).in("contato_id", f),
    ])));
    const ltv = new Map();
    const papeis = new Map();
    for (const [a, b] of respostas) {
      if (a.error || b.error) throw new Error((a.error || b.error).message);
      for (const l of a.data || []) ltv.set(l.contato_id, l);
      for (const p of b.data || []) papeis.set(p.contato_id, p);
    }
    return contatos.map((c) => ({
      ...c,
      ltv_liquido: dinheiro(ltv.get(c.id)?.ltv_liquido),
      pedidos_pagos: Number(ltv.get(c.id)?.pedidos_pagos || 0),
      papeis: papeis.has(c.id)
        ? ["parceiro", "cliente", "aluno", "ex_aluno", "lead"].filter((p) => papeis.get(c.id)[p])
        : [],
    }));
  } catch (e) {
    console.warn("[contatos] sem LTV na lista:", e.message);
    return contatos;
  }
}

// ---------------------------------------------------------------------------
// Linha do tempo

// O que o banco monta (`contato_linha_do_tempo`, seção 13 do 05-ltv.sql) e o que
// a API acrescenta do WhatsApp, que só se liga à pessoa pelo telefone.
const TIPOS_DO_BANCO = [
  "nota", "negocio", "papel", "consentimento", "pedido", "pagamento", "matricula",
  "matricula_concluida", "nps", "tarefa", "tarefa_concluida", "indicacao", "disparo",
];
const TIPOS_DO_WHATSAPP = ["mensagem", "nota_interna", "atendimento"];
export const TIPOS_DA_LINHA = [...TIPOS_DO_BANCO, ...TIPOS_DO_WHATSAPP];

const TAMANHO_DO_TEXTO = 280;
const NOME_DE_MIDIA = {
  imagem: "imagem", audio: "áudio", video: "vídeo", documento: "documento", sticker: "figurinha",
  localizacao: "localização", contato: "contato",
};

function cortar(texto) {
  const limpo = String(texto).replace(/\s+/g, " ").trim();
  return limpo.length > TAMANHO_DO_TEXTO ? `${limpo.slice(0, TAMANHO_DO_TEXTO - 1)}…` : limpo;
}

/** O texto de uma mensagem: o conteúdo é string (antigo) ou blocos da Anthropic. */
function textoDaMensagem(m) {
  const c = m.conteudo;
  let texto = "";
  if (typeof c === "string") texto = c;
  else if (Array.isArray(c)) texto = c.filter((b) => b?.type === "text" && b.text).map((b) => b.text).join(" ");
  texto = cortar(texto);
  if (texto) return texto;
  // Mídia sem legenda: melhor dizer o que foi do que mostrar uma linha vazia.
  return m.tipo && m.tipo !== "texto" ? `[${NOME_DE_MIDIA[m.tipo] || m.tipo}]` : "";
}

/** A ficha que vale (segue a cadeia de mesclas), com os telefones de todas as fichas juntadas nela. */
async function telefonesDaPessoa(sb, clienteId, contato) {
  let viva = contato;
  for (let passo = 0; viva.mesclado_em_id && passo < 10; passo++) {
    const { data, error } = await sb.from("contatos")
      .select("id, telefone_e164, campos, mesclado_em_id, anonimizado_em")
      .eq("cliente_id", clienteId).eq("id", viva.mesclado_em_id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) break;
    viva = data;
  }
  if (viva.anonimizado_em || contato.anonimizado_em) return [];
  const extras = Array.isArray(viva.campos?.telefones_extras) ? viva.campos.telefones_extras : [];
  return unicos([viva.telefone_e164, contato.telefone_e164, ...extras]
    .filter((t) => t && !String(t).startsWith("anonimizado"))
    .map((t) => chaveTelefone(t)));
}

/**
 * Mensagens e atendimentos do WhatsApp da pessoa. Devolve também até onde a
 * leitura foi (`ate`) e se parou no limite (`cheia`): é o que deixa o `juntar`
 * saber até que ponto a fonte está completa.
 */
async function doWhatsApp(sb, clienteId, contato, { antes, n, tipos }) {
  const vazio = { itens: [], cheia: false, ate: null };
  const quer = (t) => !tipos || tipos.includes(t);
  if (!TIPOS_DO_WHATSAPP.some(quer)) return vazio;

  const chaves = await telefonesDaPessoa(sb, clienteId, contato);
  if (!chaves.length) return vazio;

  // O filtro por chave é aqui, e não no banco, porque `conversas` guarda o
  // telefone cru. É o mesmo corte de `historicoDoContato` (as 200 mais recentes).
  const { data: conversas, error } = await sb.from("conversas")
    .select("id, canal, contato, telefone").eq("cliente_id", clienteId)
    .order("ultima_em", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  const ids = (conversas || []).filter((c) => chaves.includes(chaveTelefone(c.contato || c.telefone))).map((c) => c.id);
  if (!ids.length) return vazio;

  const itens = [];
  const limites = [];

  if (quer("mensagem") || quer("nota_interna")) {
    // Lê o dobro: mensagem sem texto (chamada de ferramenta da IA) é descartada.
    const bruto = n * 2;
    let consulta = sb.from("mensagens")
      .select("id, conversa_id, papel, direcao, tipo, conteudo, interna, status, criado_em").in("conversa_id", ids);
    if (antes) consulta = consulta.lte("criado_em", antes);
    const { data, error: erroM } = await consulta.order("criado_em", { ascending: false }).limit(bruto);
    if (erroM) throw new Error(erroM.message);
    const linhas = data || [];
    for (const m of linhas) {
      const tipo = m.interna ? "nota_interna" : "mensagem";
      if (!quer(tipo)) continue;
      const texto = textoDaMensagem(m);
      if (!texto) continue;
      itens.push({
        quando: m.criado_em, tipo,
        titulo: m.interna ? "Nota interna" : m.direcao === "saida" ? "Enviada" : "Recebida",
        detalhe: { texto, status: m.status || null, conversa_id: m.conversa_id },
        autor: null, ref_id: m.id,
      });
    }
    if (linhas.length >= bruto) limites.push(linhas[linhas.length - 1].criado_em);
  }

  if (quer("atendimento")) {
    let consulta = sb.from("atendimentos")
      .select("id, conversa_id, atendente_id, entrou_fila, assumida_em, encerrada_em, desfecho, motivo, assumido_por")
      .in("conversa_id", ids);
    if (antes) consulta = consulta.lte("entrou_fila", antes);
    const { data, error: erroA } = await consulta.order("entrou_fila", { ascending: false }).limit(n);
    if (erroA) throw new Error(erroA.message);
    for (const a of data || []) {
      itens.push({
        quando: a.entrou_fila, tipo: "atendimento", titulo: a.desfecho ? `Atendimento (${a.desfecho})` : "Atendimento",
        detalhe: { assumida_em: a.assumida_em, encerrada_em: a.encerrada_em, motivo: a.motivo, conversa_id: a.conversa_id },
        autor: a.assumido_por || null, ref_id: a.id,
      });
    }
    if ((data || []).length >= n) limites.push(data[data.length - 1].entrou_fila);
  }

  // Várias leituras limitadas: a fonte só é completa até a mais curta delas.
  const ate = limites.length ? limites.reduce((a, b) => (Date.parse(a) > Date.parse(b) ? a : b)) : null;
  return { itens, cheia: limites.length > 0, ate };
}

/** Do mais novo para o mais antigo; empate pelo tipo e pelo id, para a ordem não mudar entre chamadas. */
function maisNovoPrimeiro(a, b) {
  return (Date.parse(b.quando) - Date.parse(a.quando))
    || String(a.tipo).localeCompare(b.tipo) || String(a.ref_id).localeCompare(String(b.ref_id));
}

/**
 * Junta as fontes numa página só. Uma fonte que parou no limite pode ter coisa
 * mais antiga ainda sem ler, então nada abaixo do ponto onde ela parou entra
 * nesta página (entra na próxima, que começa onde esta termina).
 */
export function juntarLinha(fontes, n) {
  const piso = fontes.filter((f) => f.cheia && f.ate)
    .map((f) => f.ate).reduce((a, b) => (Date.parse(a) > Date.parse(b) ? a : b), null);
  const todos = fontes.flatMap((f) => f.itens).sort(maisNovoPrimeiro);
  const seguros = piso ? todos.filter((i) => Date.parse(i.quando) >= Date.parse(piso)) : todos;

  const pagina = seguros.slice(0, n);
  // Não corta no meio de um mesmo instante: a próxima página começa DEPOIS dele.
  while (pagina.length && pagina.length < seguros.length
    && Date.parse(seguros[pagina.length].quando) === Date.parse(pagina[pagina.length - 1].quando)) {
    pagina.push(seguros[pagina.length]);
  }
  const sobrou = pagina.length < todos.length || fontes.some((f) => f.cheia);
  const proximo = !sobrou ? null : pagina.length ? pagina[pagina.length - 1].quando : piso;
  return { eventos: pagina, proximo };
}

/**
 * Tudo o que aconteceu com a pessoa, do mais novo para o mais antigo, em
 * páginas. `antes` é o `proximo` da página anterior e vale até ele, INCLUSIVE:
 * quem chama descarta o que já mostrou (a tela faz isso). Devolve null se o contato
 * não é da empresa; contato mesclado abre a história da ficha que valeu.
 */
export async function linhaDoTempo(sb, clienteId, contatoId, { antes, limite, tipos } = {}) {
  if (!UUID.test(String(contatoId || ""))) return null;

  const { data: contato, error } = await sb.from("contatos")
    .select("id, telefone_e164, campos, mesclado_em_id, anonimizado_em")
    .eq("id", contatoId).eq("cliente_id", clienteId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!contato) return null;

  if (antes && Number.isNaN(Date.parse(antes))) throw new Error("Data inválida.");
  // Mínimo de 20: a paginação é inclusiva (ver `contato_linha_do_tempo`) e um
  // grupo de eventos do mesmo instante precisa caber inteiro numa página.
  const n = Math.min(Math.max(Number.parseInt(limite, 10) || 50, 20), 100);
  const pedidos = (Array.isArray(tipos) ? tipos : String(tipos || "").split(","))
    .map((t) => String(t).trim()).filter((t) => TIPOS_DA_LINHA.includes(t));
  const filtro = pedidos.length ? pedidos : null;

  const doBanco = filtro ? filtro.filter((t) => TIPOS_DO_BANCO.includes(t)) : null;
  let banco = { itens: [], cheia: false, ate: null };
  if (!filtro || doBanco.length) {
    const dados = await rpc(sb, "contato_linha_do_tempo", {
      p_cliente: clienteId, p_contato: contatoId, p_antes: antes || null, p_limite: n, p_tipos: doBanco,
    });
    const itens = (dados || []).map((l) => ({
      quando: l.quando, tipo: l.tipo, titulo: l.titulo, detalhe: l.detalhe || {}, autor: l.autor || null, ref_id: l.ref_id,
    }));
    banco = { itens, cheia: itens.length >= n, ate: itens.length ? itens[itens.length - 1].quando : null };
  }

  // A parte do WhatsApp pode falhar sozinha: a linha do banco continua valendo.
  let aviso = null;
  let whatsapp = { itens: [], cheia: false, ate: null };
  try {
    whatsapp = await doWhatsApp(sb, clienteId, contato, { antes: antes || null, n, tipos: filtro });
  } catch (e) {
    aviso = `As mensagens do WhatsApp não carregaram: ${e.message}`;
  }

  const { eventos, proximo } = juntarLinha([banco, whatsapp], n);
  return { eventos, proximo, aviso, tipos: TIPOS_DA_LINHA };
}

// ---------------------------------------------------------------------------
// Ação

function id(valor, nome) {
  if (!UUID.test(String(valor || ""))) throw new Error(`${nome} inválido.`);
  return String(valor);
}

async function rpc(sb, nome, args) {
  const { data, error } = await sb.rpc(nome, args);
  if (error) throw new Error(error.message);
  return data;
}

/** `quem` é o nome de quem está logado; vai para a trilha de auditoria. */
export async function acaoDaFicha(sb, clienteId, corpo, quem) {
  const ator = quem || null;
  switch (corpo.acao) {
    case "consentimento": {
      if (!FINALIDADES.includes(corpo.finalidade)) throw new Error("Finalidade inválida.");
      if (typeof corpo.concedido !== "boolean") throw new Error("Diga se o consentimento foi dado ou retirado.");
      const base = corpo.base_legal || "consentimento";
      if (!BASES_LEGAIS.includes(base)) throw new Error("Base legal inválida.");
      const consentimento_id = await rpc(sb, "crm_registrar_consentimento", {
        p_cliente: clienteId, p_contato: id(corpo.contato_id, "Contato"), p_finalidade: corpo.finalidade,
        p_concedido: corpo.concedido, p_base_legal: base, p_fonte: "painel",
        p_evidencia: String(corpo.evidencia || "").slice(0, 500) || null, p_ator: ator,
      });
      return { consentimento_id };
    }

    case "matricular": {
      const matricula_id = await rpc(sb, "crm_matricular", {
        p_cliente: clienteId, p_contato: id(corpo.contato_id, "Contato"), p_turma: id(corpo.turma_id, "Turma"), p_ator: ator,
      });
      return { matricula_id };
    }

    case "matricula-status": {
      if (!STATUS_MATRICULA.includes(corpo.status)) throw new Error("Estado de matrícula inválido.");
      await rpc(sb, "crm_mudar_matricula", {
        p_cliente: clienteId, p_matricula: id(corpo.matricula_id, "Matrícula"), p_status: corpo.status, p_ator: ator,
      });
      return { ok: true };
    }

    case "nps": {
      // Nota em branco não é nota 0: Number(null), Number("") e Number(false) dão 0, e 0 é detrator.
      const bruta = typeof corpo.nota === "string" ? corpo.nota.trim() : corpo.nota;
      const nota = typeof bruta === "number" || (typeof bruta === "string" && bruta !== "") ? Number(bruta) : NaN;
      if (!Number.isInteger(nota) || nota < 0 || nota > 10) throw new Error("A nota do NPS vai de 0 a 10.");
      const nps_id = await rpc(sb, "crm_registrar_nps", {
        p_cliente: clienteId, p_contato: id(corpo.contato_id, "Contato"), p_turma: id(corpo.turma_id, "Turma"),
        p_nota: nota, p_comentario: String(corpo.comentario || "").slice(0, 1000) || null,
      });
      return { nps_id };
    }

    case "mesclar": {
      const origem = id(corpo.origem, "Ficha de origem");
      const destino = id(corpo.destino, "Ficha de destino");
      if (origem === destino) throw new Error("Escolha duas fichas diferentes.");
      await rpc(sb, "crm_mesclar_contatos", { p_cliente: clienteId, p_origem: origem, p_destino: destino, p_ator: ator });
      return { ok: true, destino };
    }

    case "anonimizar": {
      // Irreversível. A tela pede para digitar o nome; aqui só se confere que
      // a confirmação veio, para ninguém anonimizar por um POST perdido.
      if (corpo.confirmar !== true) throw new Error("Confirme a anonimização.");
      await rpc(sb, "crm_anonimizar_contato", { p_cliente: clienteId, p_contato: id(corpo.contato_id, "Contato"), p_ator: ator });
      return { ok: true };
    }
  }
  throw new Error("Ação desconhecida.");
}
