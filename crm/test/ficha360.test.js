// A ficha 360 (LTV, papéis, consentimentos, matrículas, NPS), as ações da
// equipe sobre ela e a tela de turmas: o que a API lê, o que manda para o
// banco e o que recusa antes de mandar.
//
// As regras do banco (contato mesclado é recusado, turma encerrada não
// matricula...) têm teste próprio em PGlite (ltv-banco.test.js). Aqui o banco
// é o dublê em memória, e o `rpc` só registra com que argumentos foi chamado:
// esse é o contrato entre o código e o SQL.

import test from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, {
  SESSION_SECRET: "segredo-local-de-teste",
  SUPABASE_URL: "https://supabase.invalid",
  SUPABASE_SECRET_KEY: "chave-local-de-teste",
});

const { bancoDeMentira } = await import("./bancoMemoria.js");
const { fichaLtv, anexarLtv, acaoDaFicha, linhaDoTempo, juntarLinha } = await import("../api/_ficha360.js");
const { listarTurmas, alunosDaTurma, salvarTurma, concluirTurma } = await import("../api/_turmas.js");
const { listarContatos, possiveisDuplicados, etiquetasDoCliente, importarContatos } = await import("../api/_crm.js");
const { default: painelTurmas } = await import("../api/painel-turmas.js");
const { default: painelConversas } = await import("../api/painel-conversas.js");
const { gerarToken } = await import("../api/_painel.js");

const u = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const EMP = u(1);
const OUTRA = u(2);
const ANA = u(10);
const BIA = u(11);
const CARLA = u(12);
const PROD = u(20);
const TURMA1 = u(30);
const TURMA2 = u(31);
const TURMA3 = u(32);

function mundo(extra = {}, rpc = {}) {
  const chamadas = [];
  const respostas = {
    crm_registrar_consentimento: () => u(900),
    crm_matricular: () => u(901),
    crm_mudar_matricula: () => null,
    crm_registrar_nps: () => u(902),
    crm_mesclar_contatos: () => null,
    crm_anonimizar_contato: () => null,
    crm_concluir_turma: () => 3,
    ...rpc,
  };
  const stubs = Object.fromEntries(Object.entries(respostas).map(([nome, fn]) => [nome, (t, args) => {
    chamadas.push([nome, args]);
    return fn(t, args);
  }]));
  const sb = bancoDeMentira({
    contatos: [
      { id: ANA, cliente_id: EMP, nome: "Ana", telefone_e164: "+5511999990001", opt_out: false, indicado_por_id: BIA, mesclado_em_id: null, anonimizado_em: null },
      { id: BIA, cliente_id: EMP, nome: "Bia", telefone_e164: "+5511999990002", opt_out: false, mesclado_em_id: null, anonimizado_em: null },
      { id: CARLA, cliente_id: EMP, nome: "Carla", telefone_e164: "+5511999990003", opt_out: false, mesclado_em_id: ANA, anonimizado_em: null },
      { id: u(13), cliente_id: OUTRA, nome: "De outra empresa", telefone_e164: "+5511999990004" },
    ],
    crm_contato_ltv: [{ cliente_id: EMP, contato_id: ANA, ltv_bruto: "1000.00", ltv_liquido: "950.00", pedidos_pagos: 2, primeira_compra: "2026-01-01", ultima_compra: "2026-03-01" }],
    crm_contato_papeis: [{ cliente_id: EMP, contato_id: ANA, lead: false, aluno: true, ex_aluno: false, cliente: false, parceiro: true }],
    crm_jornada: [{ cliente_id: EMP, contato_id: ANA, etapa: "lead", motivo: "contato_criado", ocorreu_em: "2026-01-01" }],
    crm_consentimento_atual: [{ cliente_id: EMP, contato_id: ANA, finalidade: "marketing_whatsapp", concedido: true, base_legal: "consentimento", registrado_em: "2026-01-02" }],
    crm_consentimentos: [{ id: u(500), cliente_id: EMP, contato_id: ANA, finalidade: "marketing_whatsapp", concedido: true, base_legal: "consentimento", fonte: "form", registrado_em: "2026-01-02" }],
    crm_pedidos: [
      { id: u(40), cliente_id: EMP, contato_id: ANA, status: "pago", total: "997.00", plataforma: "herospark", id_externo: "T1", criado_em: "2026-01-03" },
      { id: u(41), cliente_id: EMP, contato_id: ANA, status: "pago", total: "3.00", plataforma: "herospark", id_externo: "T2", criado_em: "2026-02-03" },
    ],
    crm_pedido_itens: [{ id: u(50), cliente_id: EMP, pedido_id: u(40), produto_id: PROD, turma_id: TURMA1, valor: "997.00" }],
    crm_pagamentos: [
      { id: u(60), cliente_id: EMP, pedido_id: u(40), tipo: "pagamento", valor: "997.00", taxa: "49.90", metodo: "pix", pago_em: "2026-01-03" },
      { id: u(61), cliente_id: EMP, pedido_id: u(41), tipo: "pagamento", valor: "3.00", taxa: "0.00", metodo: null, pago_em: "2026-02-03" },
    ],
    crm_matriculas: [
      { id: u(70), cliente_id: EMP, contato_id: ANA, turma_id: TURMA1, pedido_item_id: u(50), status: "ativa", criado_em: "2026-01-03", concluida_em: null },
      { id: u(71), cliente_id: EMP, contato_id: ANA, turma_id: TURMA2, pedido_item_id: null, status: "concluida", criado_em: "2025-06-01", concluida_em: "2025-12-01" },
    ],
    crm_progresso: [{ cliente_id: EMP, matricula_id: u(70), percentual: "40.00" }],
    crm_nps: [{ id: u(80), cliente_id: EMP, contato_id: ANA, turma_id: TURMA2, nota: 10, comentario: "ótimo", respondido_em: "2025-12-02" }],
    crm_indicacoes: [{ cliente_id: EMP, indicador_id: ANA, indicado_id: CARLA, status: "convertida", criado_em: "2026-02-01" }],
    crm_turmas: [
      { id: TURMA1, cliente_id: EMP, produto_id: PROD, nome: "Turma 1", status: "em_andamento", criado_em: "2026-01-01" },
      { id: TURMA2, cliente_id: EMP, produto_id: PROD, nome: "Turma 0", status: "concluida", criado_em: "2025-05-01" },
      { id: TURMA3, cliente_id: EMP, produto_id: PROD, nome: "Turma 2", status: "planejada", criado_em: "2026-04-01" },
    ],
    crm_produtos: [{ id: PROD, cliente_id: EMP, nome: "Momento UGC", tipo: "curso", ativo: true }],
    crm_turma_resumo: [
      { cliente_id: EMP, turma_id: TURMA1, ativas: 12, concluidas: 0, saidas: 2, respostas_nps: 4, nota_media: "8.5", nps: "50" },
      { cliente_id: EMP, turma_id: TURMA3, ativas: 0, concluidas: 0, saidas: 0, respostas_nps: 0, nota_media: null, nps: null },
    ],
    ...extra,
  }, { unicos: { crm_turmas: [["produto_id", "nome"]] }, rpc: stubs });
  return { sb, chamadas };
}

// ---------------------------------------------------------------------------
// Leitura da ficha

test("a ficha traz LTV, papéis, consentimentos, pedidos, matrículas, NPS e indicações da pessoa", async () => {
  const { sb } = mundo();
  const f = await fichaLtv(sb, EMP, ANA);

  assert.deepEqual(f.ltv, { bruto: 1000, liquido: 950, pedidos_pagos: 2, primeira_compra: "2026-01-01", ultima_compra: "2026-03-01" });
  assert.deepEqual(f.papeis, ["parceiro", "aluno"], "do mais importante para o menos, só o que vale hoje");

  const c = Object.fromEntries(f.consentimentos.map((x) => [x.finalidade, x.concedido]));
  assert.equal(c.marketing_whatsapp, true);
  assert.equal(c.marketing_email, null, "nunca registrado não é o mesmo que recusado");
  assert.equal(f.consentimentos.length, 5);

  const p1 = f.pedidos.find((p) => p.id === u(40));
  assert.deepEqual(p1.itens, [{ produto: "Momento UGC", turma: "Turma 1", valor: 997 }]);
  assert.equal(p1.total, 997);
  assert.equal(p1.pagamentos[0].taxa, 49.9);
  const p2 = f.pedidos.find((p) => p.id === u(41));
  assert.deepEqual(p2.itens, [], "venda de produto não cadastrado entra sem item");

  const m = Object.fromEntries(f.matriculas.map((x) => [x.id, x]));
  assert.equal(m[u(70)].origem, "compra");
  assert.equal(m[u(70)].progresso, 40);
  assert.equal(m[u(70)].sem_nps, true, "cursando e ainda sem NPS");
  assert.equal(m[u(71)].origem, "manual");
  assert.equal(m[u(71)].sem_nps, false, "já respondeu");
  assert.equal(m[u(71)].produto, "Momento UGC");

  assert.equal(f.nps[0].nota, 10);
  assert.equal(f.nps[0].turma, "Turma 0");

  assert.deepEqual(f.turmas_abertas.map((t) => t.id), [TURMA3], "só a turma aberta em que ela ainda não está");
  assert.equal(f.indicado_por.nome, "Bia");
  assert.deepEqual(f.indicou.map((i) => [i.nome, i.status]), [["Carla", "convertida"]]);
});

test("contato de outra empresa ou id que não é id não abre", async () => {
  const { sb } = mundo();
  assert.equal(await fichaLtv(sb, EMP, u(13)), null);
  assert.equal(await fichaLtv(sb, EMP, "nao-e-uuid"), null);
  assert.equal(await fichaLtv(sb, EMP, undefined), null);
});

test("ficha mesclada abre e diz para onde foi; quem não tem nada vem zerado, sem erro", async () => {
  const { sb } = mundo();
  const f = await fichaLtv(sb, EMP, CARLA);
  assert.equal(f.mesclado_em.id, ANA);
  assert.equal(f.mesclado_em.nome, "Ana");
  assert.deepEqual(f.ltv, { bruto: 0, liquido: 0, pedidos_pagos: 0, primeira_compra: null, ultima_compra: null });
  assert.deepEqual(f.papeis, []);
  assert.deepEqual(f.pedidos, []);
  assert.deepEqual(f.matriculas, []);
  assert.equal(f.turmas_abertas.length, 2, "sem matrícula nenhuma, as duas turmas abertas aparecem");
});

test("falha numa consulta da ficha vira erro, não ficha pela metade", async () => {
  const { sb } = mundo();
  const de = sb.from;
  sb.from = (t) => {
    if (t !== "crm_pedidos") return de(t);
    const q = de(t);
    q.then = (ok) => Promise.resolve({ data: null, error: { message: "banco fora" } }).then(ok);
    return q;
  };
  await assert.rejects(fichaLtv(sb, EMP, ANA), /banco fora/);
});

test("a lista de contatos ganha LTV e papéis; sem as visões, a lista vem como estava", async () => {
  const { sb } = mundo();
  const lista = await anexarLtv(sb, EMP, [{ id: ANA, nome: "Ana" }, { id: BIA, nome: "Bia" }]);
  assert.equal(lista[0].ltv_liquido, 950);
  assert.equal(lista[0].pedidos_pagos, 2);
  assert.deepEqual(lista[0].papeis, ["parceiro", "aluno"]);
  assert.equal(lista[1].ltv_liquido, 0);
  assert.deepEqual(lista[1].papeis, []);

  const quebrado = { from() { throw new Error("visão não existe"); } };
  const sem = await anexarLtv(quebrado, EMP, [{ id: ANA, nome: "Ana" }]);
  assert.deepEqual(sem, [{ id: ANA, nome: "Ana" }]);
  assert.deepEqual(await anexarLtv(sb, EMP, []), []);
});

test("ficha mesclada e anonimizada saem da lista, das etiquetas e dos possíveis duplicados", async () => {
  const { sb } = mundo({
    contatos: [
      { id: ANA, cliente_id: EMP, nome: "Ana", email: "a@x.com", etiquetas: ["aluno"], mesclado_em_id: null, anonimizado_em: null, telefone_e164: "+1" },
      { id: BIA, cliente_id: EMP, nome: "Ana (antiga)", email: "a@x.com", etiquetas: ["aluno"], mesclado_em_id: ANA, anonimizado_em: null, telefone_e164: "+2" },
      { id: CARLA, cliente_id: EMP, nome: "Anonimizado", email: null, etiquetas: ["aluno"], mesclado_em_id: null, anonimizado_em: "2026-01-01", telefone_e164: "anonimizado:x" },
    ],
  });
  assert.deepEqual((await listarContatos(sb, EMP)).contatos.map((c) => c.id), [ANA]);
  assert.deepEqual(await etiquetasDoCliente(sb, EMP), [{ nome: "aluno", quantos: 1 }]);
  assert.deepEqual(await possiveisDuplicados(sb, EMP), [], "depois de mesclar, o par deixa de ser apontado");
});

test("importar lista: telefone de ficha juntada a outra é recusado com o motivo, o resto entra", async () => {
  const sb = bancoDeMentira({
    contatos: [
      { id: ANA, cliente_id: EMP, telefone_e164: "+5511999990001", nome: "Ana", email: null, etiquetas: ["aluno"], mesclado_em_id: null },
      { id: CARLA, cliente_id: EMP, telefone_e164: "+5511999990003", nome: "Carla antiga", email: null, etiquetas: ["lead"], mesclado_em_id: ANA },
    ],
  }, { unicos: { contatos: [["cliente_id", "telefone_e164"]] } });

  const r = await importarContatos(sb, EMP, [
    { telefone: "11999990001", nome: "", etiquetas: [] },          // já existe: mantém o nome, ganha a etiqueta
    { telefone: "11999990003", nome: "Carla", etiquetas: [] },      // ficha juntada
    { telefone: "11999990009", nome: "Nova", etiquetas: [] },       // nova
  ], ["lista-maio"]);

  assert.equal(r.gravados, 2);
  assert.equal(r.repetidos, 1);
  assert.deepEqual(r.recusadas.map((x) => [x.linha, x.valor]), [[2, "+5511999990003"]]);
  assert.match(r.recusadas[0].motivo, /juntada a outra/);

  const ana = sb.tabelas.contatos.find((c) => c.id === ANA);
  assert.equal(ana.nome, "Ana", "o nome que já estava salvo não se perde");
  assert.deepEqual([...ana.etiquetas].sort(), ["aluno", "lista-maio"]);
  const carla = sb.tabelas.contatos.find((c) => c.id === CARLA);
  assert.deepEqual(carla.etiquetas, ["lead"], "a ficha juntada não é mexida");
  assert.equal(carla.nome, "Carla antiga");
  assert.ok(sb.tabelas.contatos.some((c) => c.telefone_e164 === "+5511999990009"));
});

test("importar lista só com telefones de fichas juntadas não grava nada", async () => {
  const sb = bancoDeMentira({
    contatos: [{ id: CARLA, cliente_id: EMP, telefone_e164: "+5511999990003", nome: "Carla", etiquetas: [], mesclado_em_id: ANA }],
  }, { unicos: { contatos: [["cliente_id", "telefone_e164"]] } });
  const r = await importarContatos(sb, EMP, [{ telefone: "11999990003", nome: "Carla" }], []);
  assert.deepEqual([r.gravados, r.repetidos, r.recusadas.length], [0, 0, 1]);
});

// ---------------------------------------------------------------------------
// Ações

test("consentimento: manda para a função do banco com o autor, e confere o formato antes", async () => {
  const { sb, chamadas } = mundo();
  const r = await acaoDaFicha(sb, EMP, { acao: "consentimento", contato_id: ANA, finalidade: "marketing_email", concedido: true, evidencia: "assinou o termo" }, "Rita");
  assert.equal(r.consentimento_id, u(900));
  assert.deepEqual(chamadas[0], ["crm_registrar_consentimento", {
    p_cliente: EMP, p_contato: ANA, p_finalidade: "marketing_email", p_concedido: true,
    p_base_legal: "consentimento", p_fonte: "painel", p_evidencia: "assinou o termo", p_ator: "Rita",
  }]);

  const ruim = (c) => acaoDaFicha(sb, EMP, { acao: "consentimento", contato_id: ANA, finalidade: "marketing_email", concedido: true, ...c }, "Rita");
  await assert.rejects(ruim({ finalidade: "outra" }), /Finalidade inválida/);
  await assert.rejects(ruim({ concedido: "sim" }), /consentimento foi dado ou retirado/);
  await assert.rejects(ruim({ base_legal: "porque sim" }), /Base legal inválida/);
  await assert.rejects(ruim({ contato_id: "x" }), /Contato inválido/);
  assert.equal(chamadas.length, 1, "nada do que foi recusado chegou ao banco");
});

test("matricular, mudar matrícula e NPS passam pelas funções certas", async () => {
  const { sb, chamadas } = mundo();
  await acaoDaFicha(sb, EMP, { acao: "matricular", contato_id: ANA, turma_id: TURMA3 }, "Rita");
  await acaoDaFicha(sb, EMP, { acao: "matricula-status", matricula_id: u(70), status: "desistente" }, "Rita");
  await acaoDaFicha(sb, EMP, { acao: "nps", contato_id: ANA, turma_id: TURMA1, nota: "9", comentario: "gostei" }, "Rita");
  assert.deepEqual(chamadas.map((c) => c[0]), ["crm_matricular", "crm_mudar_matricula", "crm_registrar_nps"]);
  assert.deepEqual(chamadas[0][1], { p_cliente: EMP, p_contato: ANA, p_turma: TURMA3, p_ator: "Rita" });
  assert.deepEqual(chamadas[1][1], { p_cliente: EMP, p_matricula: u(70), p_status: "desistente", p_ator: "Rita" });
  assert.equal(chamadas[2][1].p_nota, 9, "a nota chega como número");

  await assert.rejects(acaoDaFicha(sb, EMP, { acao: "matricula-status", matricula_id: u(70), status: "sumiu" }, "Rita"), /Estado de matrícula inválido/);
  for (const nota of [11, -1, 7.5, "abc", null, "", undefined, false, true]) {
    await assert.rejects(acaoDaFicha(sb, EMP, { acao: "nps", contato_id: ANA, turma_id: TURMA1, nota }, "Rita"), /de 0 a 10/, String(nota));
  }
});

test("erro do banco volta com a mensagem dele", async () => {
  const { sb } = mundo({}, { crm_matricular: () => { throw new Error("Turma x não existe ou já terminou"); } });
  await assert.rejects(acaoDaFicha(sb, EMP, { acao: "matricular", contato_id: ANA, turma_id: TURMA1 }, "Rita"), /já terminou/);
});

test("mesclar: duas fichas diferentes, com o autor; a mesma ficha duas vezes não passa", async () => {
  const { sb, chamadas } = mundo();
  const r = await acaoDaFicha(sb, EMP, { acao: "mesclar", origem: BIA, destino: ANA }, "Rita");
  assert.deepEqual(r, { ok: true, destino: ANA });
  assert.deepEqual(chamadas[0], ["crm_mesclar_contatos", { p_cliente: EMP, p_origem: BIA, p_destino: ANA, p_ator: "Rita" }]);
  await assert.rejects(acaoDaFicha(sb, EMP, { acao: "mesclar", origem: ANA, destino: ANA }, "Rita"), /duas fichas diferentes/);
  await assert.rejects(acaoDaFicha(sb, EMP, { acao: "mesclar", origem: ANA }, "Rita"), /destino inválido/);
});

test("anonimizar só com a confirmação", async () => {
  const { sb, chamadas } = mundo();
  await assert.rejects(acaoDaFicha(sb, EMP, { acao: "anonimizar", contato_id: ANA }, "Rita"), /Confirme/);
  await assert.rejects(acaoDaFicha(sb, EMP, { acao: "anonimizar", contato_id: ANA, confirmar: "true" }, "Rita"), /Confirme/);
  assert.equal(chamadas.length, 0);
  await acaoDaFicha(sb, EMP, { acao: "anonimizar", contato_id: ANA, confirmar: true }, "Rita");
  assert.deepEqual(chamadas[0], ["crm_anonimizar_contato", { p_cliente: EMP, p_contato: ANA, p_ator: "Rita" }]);
});

test("ação que não existe é recusada", async () => {
  const { sb } = mundo();
  await assert.rejects(acaoDaFicha(sb, EMP, { acao: "apagar-tudo" }, "Rita"), /Ação desconhecida/);
});

// ---------------------------------------------------------------------------
// Turmas

test("a lista de turmas traz os números de cada uma e os produtos", async () => {
  const { sb } = mundo();
  const r = await listarTurmas(sb, EMP);
  const t1 = r.turmas.find((t) => t.id === TURMA1);
  assert.equal(t1.produto, "Momento UGC");
  assert.equal(t1.ativas, 12);
  assert.equal(t1.saidas, 2);
  assert.equal(t1.nps, 50);
  assert.equal(t1.nota_media, 8.5);
  const t3 = r.turmas.find((t) => t.id === TURMA3);
  assert.equal(t3.nps, null, "sem resposta não é zero");
  const t2 = r.turmas.find((t) => t.id === TURMA2);
  assert.equal(t2.ativas, 0, "turma sem linha no resumo vem zerada");
  assert.deepEqual(r.produtos.map((p) => p.nome), ["Momento UGC"]);
});

test("os alunos da turma, com NPS e origem da matrícula; ficha anonimizada não mostra telefone", async () => {
  const { sb } = mundo({
    crm_matriculas: [
      { id: u(70), cliente_id: EMP, contato_id: ANA, turma_id: TURMA1, pedido_item_id: u(50), status: "ativa", criado_em: "2026-01-03" },
      { id: u(72), cliente_id: EMP, contato_id: BIA, turma_id: TURMA1, pedido_item_id: null, status: "ativa", criado_em: "2026-01-04" },
    ],
    contatos: [
      { id: ANA, cliente_id: EMP, nome: "Ana", telefone_e164: "+5511999990001" },
      { id: BIA, cliente_id: EMP, nome: "Anonimizado", telefone_e164: "anonimizado:x", anonimizado_em: "2026-02-01" },
    ],
    crm_nps: [{ id: u(80), cliente_id: EMP, contato_id: ANA, turma_id: TURMA1, nota: 9 }],
  });
  const r = await alunosDaTurma(sb, EMP, TURMA1);
  const ana = r.alunos.find((a) => a.contato_id === ANA);
  assert.equal(ana.nps, 9);
  assert.equal(ana.origem, "compra");
  assert.equal(ana.progresso, 40);
  const bia = r.alunos.find((a) => a.contato_id === BIA);
  assert.equal(bia.origem, "manual");
  assert.equal(bia.telefone_e164, null);
  assert.equal(bia.anonimizado, true);
  assert.equal(await alunosDaTurma(sb, OUTRA, TURMA1), null, "turma de outra empresa não abre");
  assert.equal(await alunosDaTurma(sb, EMP, "x"), null);
});

test("criar turma: valida produto, nome e datas, e não deixa repetir o nome no produto", async () => {
  const { sb } = mundo();
  const t = await salvarTurma(sb, EMP, { produto_id: PROD, nome: "  Turma 3  ", inicio: "2026-05-01", fim: "2026-08-01" });
  assert.equal(t.nome, "Turma 3");
  assert.equal(t.status, "planejada");

  await assert.rejects(salvarTurma(sb, EMP, { produto_id: PROD, nome: "Turma 3" }), /Já existe uma turma com esse nome/);
  await assert.rejects(salvarTurma(sb, EMP, { produto_id: PROD, nome: "" }), /nome/);
  await assert.rejects(salvarTurma(sb, EMP, { nome: "Sem produto" }), /Escolha o produto/);
  await assert.rejects(salvarTurma(sb, EMP, { produto_id: u(99), nome: "Produto que não existe" }), /Produto não encontrado/);
  await assert.rejects(salvarTurma(sb, OUTRA, { produto_id: PROD, nome: "Produto de outra empresa" }), /Produto não encontrado/);
  await assert.rejects(salvarTurma(sb, EMP, { produto_id: PROD, nome: "Datas", inicio: "2026-05-01", fim: "2026-04-01" }), /fim da turma é antes/);
  await assert.rejects(salvarTurma(sb, EMP, { produto_id: PROD, nome: "Datas", inicio: "31/05/2026" }), /Data de início inválida/);
  await assert.rejects(salvarTurma(sb, EMP, { produto_id: PROD, nome: "Já concluída", status: "concluida" }), /nasce planejada/);
});

test("editar turma: muda nome e datas; concluir e cancelar têm regra", async () => {
  const { sb } = mundo({
    crm_matriculas: [{ id: u(70), cliente_id: EMP, contato_id: ANA, turma_id: TURMA1, status: "ativa" }],
  });
  const t = await salvarTurma(sb, EMP, { id: TURMA3, nome: "Turma 2 (noite)", inicio: "2026-06-01" });
  assert.equal(t.nome, "Turma 2 (noite)");
  assert.equal(t.inicio, "2026-06-01");

  await assert.rejects(salvarTurma(sb, EMP, { id: TURMA3, status: "concluida" }), /botão Concluir/);
  await assert.rejects(salvarTurma(sb, EMP, { id: TURMA1, status: "cancelada" }), /alunos ativos/);
  assert.equal((await salvarTurma(sb, EMP, { id: TURMA3, status: "cancelada" })).status, "cancelada");
  await assert.rejects(salvarTurma(sb, EMP, { id: TURMA3, status: "planejada" }), /não reabre/);
  await assert.rejects(salvarTurma(sb, EMP, { id: TURMA2, status: "em_andamento" }), /não reabre/);
  await assert.rejects(salvarTurma(sb, OUTRA, { id: TURMA1, nome: "x" }), /não encontrada/);
  await assert.rejects(salvarTurma(sb, EMP, { id: TURMA3, inicio: "2026-09-01", fim: "2026-07-01" }), /fim da turma é antes/);
});

test("concluir turma chama a função do banco e devolve quantos alunos concluíram", async () => {
  const { sb, chamadas } = mundo();
  assert.deepEqual(await concluirTurma(sb, EMP, TURMA1, "Rita"), { concluidos: 3 });
  assert.deepEqual(chamadas[0], ["crm_concluir_turma", { p_cliente: EMP, p_turma: TURMA1, p_ator: "Rita" }]);
  await assert.rejects(concluirTurma(sb, EMP, "x", "Rita"), /Turma inválida/);
});

// ---------------------------------------------------------------------------
// Rotas: quem pode

function dubloHttp(tabelas = {}) {
  const saiu = [];
  const falso = async (url, opcoes = {}) => {
    const u = new URL(String(url));
    saiu.push({ caminho: u.pathname, metodo: opcoes.method || "GET", corpo: opcoes.body });
    if (u.pathname.startsWith("/rest/v1/rpc/")) return Response.json(null);
    const tabela = u.pathname.replace("/rest/v1/", "");
    const aceita = String(opcoes.headers?.Accept || opcoes.headers?.accept || "");
    const linhas = tabelas[tabela] || [];
    if (aceita.includes("vnd.pgrst.object")) return linhas.length ? Response.json(linhas[0]) : new Response(null, { status: 204 });
    return Response.json(linhas);
  };
  return { saiu, falso };
}

async function pedir(handler, dublo, { metodo = "GET", query = {}, body, token }) {
  const req = { method: metodo, query, headers: { authorization: `Bearer ${token}` }, body };
  const res = { status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  const original = globalThis.fetch;
  globalThis.fetch = dublo.falso;
  try { await handler(req, res); } finally { globalThis.fetch = original; }
  return res;
}

const operador = () => gerarToken({ tipo: "operador" });
const atendente = () => gerarToken({ tipo: "atendente", atendente: u(77), cliente: EMP });

test("atendente não vê turmas nem faz ação sobre a ficha: é área do operador", async () => {
  const dublo = dubloHttp({
    atendentes: [{ cliente_id: EMP, nome: "Atendente", papel: "atendente", ativo: true, versao_sessao: 1, clientes: { ativo: true, modulos: {} } }],
  });
  const a = await pedir(painelTurmas, dublo, { query: { cliente: EMP }, token: atendente() });
  assert.equal(a.code, 403);
  const b = await pedir(painelConversas, dublo, {
    metodo: "POST", query: { rota: "contatos", cliente: EMP },
    body: { acao: "mesclar", origem: ANA, destino: BIA }, token: atendente(),
  });
  assert.equal(b.code, 403);
  assert.equal(dublo.saiu.filter((s) => s.caminho.includes("/rpc/")).length, 0, "nada chegou ao banco");
});

test("operador: ação da ficha vai para o banco com o nome de quem fez; sem cliente é recusado", async () => {
  const dublo = dubloHttp();
  const r = await pedir(painelConversas, dublo, {
    metodo: "POST", query: { rota: "contatos", cliente: EMP },
    body: { acao: "mesclar", origem: BIA, destino: ANA }, token: operador(),
  });
  assert.equal(r.code, 200);
  const chamada = dublo.saiu.find((s) => s.caminho === "/rest/v1/rpc/crm_mesclar_contatos");
  assert.ok(chamada, "chamou a função de mesclar");
  assert.equal(JSON.parse(chamada.corpo).p_ator, "Operador");

  const sem = await pedir(painelTurmas, dubloHttp(), { query: {}, token: operador() });
  assert.equal(sem.code, 403, "operador sem dizer o cliente não vê tudo");
});

test("operador: turma que não existe é 404 e ação desconhecida é 400", async () => {
  const dublo = dubloHttp();
  const a = await pedir(painelTurmas, dublo, { query: { cliente: EMP, turma: TURMA1 }, token: operador() });
  assert.equal(a.code, 404);
  const b = await pedir(painelTurmas, dublo, { metodo: "POST", query: { cliente: EMP }, body: { acao: "apagar" }, token: operador() });
  assert.equal(b.code, 400);
  const c = await pedir(painelTurmas, dublo, { metodo: "PUT", query: { cliente: EMP }, token: operador() });
  assert.equal(c.code, 405);
});

// ---------------------------------------------------------------------------
// Linha do tempo: o que o banco monta + o que a API traz do WhatsApp

const CONV = u(300);
const CONV_ALHEIA = u(301);

/** O dublê do banco com a linha do tempo respondendo o que se pedir (e guardando com que argumentos foi chamada). */
function mundoDoTempo(doBanco = [], extra = {}) {
  const pedidos = [];
  const m = mundo({
    conversas: [
      { id: CONV, cliente_id: EMP, canal: "whatsapp", contato: "5511999990001", telefone: "5511999990001", ultima_em: "2026-03-01T00:00:00Z" },
      { id: CONV_ALHEIA, cliente_id: EMP, canal: "whatsapp", contato: "5511888880000", telefone: "5511888880000", ultima_em: "2026-03-02T00:00:00Z" },
    ],
    mensagens: [
      { id: u(310), conversa_id: CONV, papel: "user", direcao: "entrada", tipo: "texto", conteudo: [{ type: "text", text: "Oi, quero saber da turma" }], interna: false, criado_em: "2026-03-01T10:00:00Z" },
      { id: u(311), conversa_id: CONV, papel: "assistant", direcao: "saida", tipo: "texto", conteudo: "Claro! Te explico.", interna: false, status: "lida", criado_em: "2026-03-01T10:01:00Z" },
      { id: u(312), conversa_id: CONV, papel: "assistant", direcao: "saida", tipo: "texto", conteudo: [{ type: "tool_use", name: "buscar" }], interna: false, criado_em: "2026-03-01T10:02:00Z" },
      { id: u(313), conversa_id: CONV, papel: "user", direcao: "entrada", tipo: "imagem", conteudo: [], interna: false, criado_em: "2026-03-01T10:03:00Z" },
      { id: u(314), conversa_id: CONV, papel: "assistant", direcao: "saida", tipo: "texto", conteudo: "cobrar na sexta", interna: true, criado_em: "2026-03-01T10:04:00Z" },
      { id: u(315), conversa_id: CONV_ALHEIA, papel: "user", direcao: "entrada", tipo: "texto", conteudo: "mensagem de outra pessoa", interna: false, criado_em: "2026-03-01T10:05:00Z" },
    ],
    atendimentos: [
      { id: u(320), conversa_id: CONV, entrou_fila: "2026-03-01T09:59:00Z", assumida_em: "2026-03-01T10:10:00Z", encerrada_em: null, desfecho: null, motivo: "pediu humano", assumido_por: "Rita" },
    ],
    ...extra,
  }, {
    contato_linha_do_tempo: (t, args) => { pedidos.push(args); return doBanco; },
  });
  return { ...m, pedidos };
}

const evento = (quando, tipo, ref, extra = {}) => ({ quando, tipo, titulo: tipo, detalhe: {}, autor: null, ref_id: ref, ...extra });

test("linha do tempo: mistura o que o banco devolveu com mensagens e atendimentos, sem lixo de ferramenta nem conversa alheia", async () => {
  const { sb, pedidos } = mundoDoTempo([
    evento("2026-03-01T12:00:00Z", "pedido", "p1"),
    evento("2026-02-01T12:00:00Z", "nota", "n1", { detalhe: { texto: "ligou" }, autor: "Rita" }),
  ]);
  const r = await linhaDoTempo(sb, EMP, ANA, {});

  assert.deepEqual(r.eventos.map((e) => e.tipo),
    ["pedido", "nota_interna", "mensagem", "mensagem", "mensagem", "atendimento", "nota"]);
  const textos = r.eventos.filter((e) => e.tipo === "mensagem").map((e) => e.detalhe.texto);
  assert.deepEqual(textos, ["[imagem]", "Claro! Te explico.", "Oi, quero saber da turma"], "mídia sem legenda diz o que foi; chamada de ferramenta some");
  assert.equal(r.eventos.find((e) => e.titulo === "Enviada").detalhe.status, "lida");
  assert.equal(r.eventos.find((e) => e.tipo === "nota_interna").detalhe.texto, "cobrar na sexta");
  assert.ok(!JSON.stringify(r).includes("outra pessoa"), "a conversa de outro telefone não entra");
  const at = r.eventos.find((e) => e.tipo === "atendimento");
  assert.equal(at.autor, "Rita");
  assert.equal(at.detalhe.motivo, "pediu humano");
  assert.equal(r.proximo, null, "nada mais para carregar");
  assert.equal(r.aviso, null);

  assert.deepEqual(pedidos[0], { p_cliente: EMP, p_contato: ANA, p_antes: null, p_limite: 50, p_tipos: null });
  const instantes = r.eventos.map((e) => Date.parse(e.quando));
  assert.deepEqual(instantes, [...instantes].sort((a, b) => b - a), "do mais novo para o mais antigo");
});

test("linha do tempo: contato de outra empresa ou inexistente é null; data ruim é erro", async () => {
  const { sb } = mundoDoTempo();
  assert.equal(await linhaDoTempo(sb, EMP, u(13)), null);
  assert.equal(await linhaDoTempo(sb, EMP, "nao-e-uuid"), null);
  await assert.rejects(linhaDoTempo(sb, EMP, ANA, { antes: "ontem à noite" }), /Data inválida/);
});

test("linha do tempo: filtro de tipo só pergunta ao banco o que é dele, e só vai ao WhatsApp se pedido", async () => {
  const { sb, pedidos } = mundoDoTempo([evento("2026-03-01T12:00:00Z", "nota", "n1")]);

  const soNota = await linhaDoTempo(sb, EMP, ANA, { tipos: "nota,tipo-inventado" });
  assert.deepEqual(soNota.eventos.map((e) => e.tipo), ["nota"]);
  assert.deepEqual(pedidos[0].p_tipos, ["nota"]);

  pedidos.length = 0;
  const soMensagem = await linhaDoTempo(sb, EMP, ANA, { tipos: ["mensagem"] });
  assert.equal(pedidos.length, 0, "tipo que só existe no WhatsApp não vai ao banco");
  assert.ok(soMensagem.eventos.length === 3 && soMensagem.eventos.every((e) => e.tipo === "mensagem"));

  const lixo = await linhaDoTempo(sb, EMP, ANA, { tipos: "xyz" });
  assert.ok(lixo.eventos.length > 0, "filtro que não reconhece nada é como não filtrar");
});

test("linha do tempo: telefone das fichas juntadas e ficha anonimizada", async () => {
  // CARLA foi mesclada em ANA: a história dela é a de ANA, com o telefone de ANA
  const { sb } = mundoDoTempo();
  const viaMesclada = await linhaDoTempo(sb, EMP, CARLA, { tipos: "mensagem" });
  assert.equal(viaMesclada.eventos.length, 3, "abrir pela ficha mesclada mostra a conversa da ficha que valeu");

  // telefone extra guardado na mescla
  const comExtra = mundoDoTempo([], {
    contatos: [
      { id: ANA, cliente_id: EMP, nome: "Ana", telefone_e164: "+5511999990099", campos: { telefones_extras: ["+5511999990001"] }, mesclado_em_id: null, anonimizado_em: null },
    ],
  });
  assert.equal((await linhaDoTempo(comExtra.sb, EMP, ANA, { tipos: "mensagem" })).eventos.length, 3);

  const anonima = mundoDoTempo([], {
    contatos: [{ id: ANA, cliente_id: EMP, nome: "Anonimizado", telefone_e164: "anonimizado:" + ANA, mesclado_em_id: null, anonimizado_em: "2026-03-01" }],
  });
  const r = await linhaDoTempo(anonima.sb, EMP, ANA, {});
  assert.equal(r.eventos.filter((e) => e.tipo === "mensagem").length, 0, "ficha anonimizada não puxa mensagem por telefone");
});

test("linha do tempo: falha só do WhatsApp não derruba a parte do banco, e vira aviso", async () => {
  const { sb } = mundoDoTempo([evento("2026-03-01T12:00:00Z", "pedido", "p1")]);
  const quebrado = { ...sb, from: (t) => { if (t === "conversas") throw new Error("banco fora do ar"); return sb.from(t); } };
  const r = await linhaDoTempo(quebrado, EMP, ANA, {});
  assert.deepEqual(r.eventos.map((e) => e.tipo), ["pedido"]);
  assert.match(r.aviso, /WhatsApp não carregaram: banco fora do ar/);

  // já a falha do banco derruba tudo: sem a linha principal não há o que mostrar
  const semFuncao = bancoDeMentira({ contatos: [{ id: ANA, cliente_id: EMP, telefone_e164: "+5511999990001" }] });
  await assert.rejects(linhaDoTempo(semFuncao, EMP, ANA, {}), /rpc desconhecida/);
});

test("juntar: página cheia de uma fonte só mostra até onde ela é completa, e o resto vai para a próxima", () => {
  const a = (h, tipo = "nota") => evento(`2026-03-01T${h}:00:00Z`, tipo, `${tipo}${h}`);
  // o banco leu 2 (cheio) e parou às 12h: mensagens de 09h não podem aparecer antes de ver o que há entre 12h e 09h no banco
  const banco = { itens: [a("15"), a("12")], cheia: true, ate: "2026-03-01T12:00:00Z" };
  const zap = { itens: [a("14", "mensagem"), a("09", "mensagem")], cheia: false, ate: null };
  const r = juntarLinha([banco, zap], 10);
  assert.deepEqual(r.eventos.map((e) => e.ref_id), ["nota15", "mensagem14", "nota12"], "09h ainda não é seguro");
  assert.equal(r.proximo, "2026-03-01T12:00:00Z", "a próxima página recomeça abaixo de 12h");

  // sem fonte cheia e sem corte: acabou
  const fim = juntarLinha([{ itens: [a("10")], cheia: false, ate: null }], 10);
  assert.equal(fim.proximo, null);

  // corte por tamanho: continua de onde parou
  const cortada = juntarLinha([{ itens: [a("15"), a("14"), a("13")], cheia: false, ate: null }], 2);
  assert.deepEqual(cortada.eventos.map((e) => e.ref_id), ["nota15", "nota14"]);
  assert.equal(cortada.proximo, "2026-03-01T14:00:00Z");

  // empate no mesmo instante não é cortado no meio
  const empate = juntarLinha([{ itens: [a("15"), evento("2026-03-01T14:00:00Z", "pedido", "x"), a("14"), a("13")], cheia: false, ate: null }], 2);
  assert.equal(empate.eventos.length, 3, "os dois de 14h ficam juntos");
  assert.equal(empate.proximo, "2026-03-01T14:00:00Z");

  // tudo da fonte cheia é mais novo que nada: o piso vira o cursor
  const semNada = juntarLinha([{ itens: [], cheia: true, ate: "2026-03-01T08:00:00Z" }], 5);
  assert.equal(semNada.proximo, "2026-03-01T08:00:00Z");
});

test("operador: a linha do tempo sai pela rota de contatos; atendente não entra", async () => {
  const dublo = dubloHttp({
    contatos: [{ id: ANA, cliente_id: EMP, telefone_e164: "+5511999990001", campos: {}, mesclado_em_id: null, anonimizado_em: null }],
  });
  const r = await pedir(painelConversas, dublo, {
    query: { rota: "contatos", cliente: EMP, contato: ANA, ver: "tempo", limite: "5" }, token: operador(),
  });
  assert.equal(r.code, 200);
  const chamada = dublo.saiu.find((s) => s.caminho === "/rest/v1/rpc/contato_linha_do_tempo");
  assert.ok(chamada, "chamou a função da linha do tempo");
  assert.equal(JSON.parse(chamada.corpo).p_limite, 20, "página nunca menor que 20 (paginação inclusiva)");
  assert.deepEqual(r.body.eventos, []);

  const naoEh = await pedir(painelConversas, dubloHttp(), {
    query: { rota: "contatos", cliente: EMP, contato: ANA, ver: "tempo" }, token: operador(),
  });
  assert.equal(naoEh.code, 404, "contato que não é da empresa");

  const dubloAt = dubloHttp({
    atendentes: [{ cliente_id: EMP, nome: "Atendente", papel: "atendente", ativo: true, versao_sessao: 1, clientes: { ativo: true, modulos: {} } }],
  });
  const b = await pedir(painelConversas, dubloAt, {
    query: { rota: "contatos", cliente: EMP, contato: ANA, ver: "tempo" }, token: atendente(),
  });
  assert.equal(b.code, 403);
  assert.equal(dubloAt.saiu.filter((s) => s.caminho.includes("/rpc/")).length, 0, "nada chegou ao banco");
});
