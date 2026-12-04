// Fase 4: os gatilhos de ciclo de vida (curso concluído, NPS respondido, aluno
// parado, contrato perto do fim) no motor de automações.
//
// O que se prova aqui: dispara uma vez por FATO, respeita as condições (com o
// padrão que a tela mostra), age na ficha do contato (não há negócio), recusa
// ao salvar o que nunca bateria, e erro do banco não passa por "ninguém a
// avisar". As visões (`crm_evento_*`) têm teste de SQL em ltv-banco.test.js; o
// dublê as faz de tabela.

import test from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, {
  SUPABASE_URL: "https://supabase.invalid",
  SUPABASE_SECRET_KEY: "chave-local-de-teste",
});

const { bancoDeMentira } = await import("./bancoMemoria.js");
const { varrerAutomacoes } = await import("../api/_fila_tarefas.js");
const { varrerCiclo } = await import("../api/_gatilhos_ciclo.js");
const { salvarAutomacao, GATILHOS } = await import("../api/_comercial.js");

const EMP = "cli-1";
const DIA = 86400000;
const AGORA = new Date("2026-12-04T15:00:00Z");
const atras = (dias) => new Date(AGORA - dias * DIA).toISOString();

function mundo(extra = {}) {
  return bancoDeMentira({
    clientes: [{ id: EMP, ativo: true }],
    crm_automacoes: [], crm_automacao_execucoes: [], crm_tarefas: [], crm_notas: [],
    crm_negocios: [], tarefas_sistema: [],
    contatos: [
      { id: "c1", cliente_id: EMP, etiquetas: ["aluno", "vip"] },
      { id: "c2", cliente_id: EMP, etiquetas: [] },
      { id: "c3", cliente_id: EMP, etiquetas: [] },
    ],
    crm_evento_curso_concluido: [], crm_evento_nps: [], crm_evento_aluno_parado: [], crm_evento_contrato_vencendo: [],
    ...extra,
  }, {
    unicos: { crm_automacao_execucoes: [["automacao_id", "chave"]] },
  });
}

const automacao = (gatilho, condicoes = {}, acoes, id = `a-${gatilho}`) => ({
  id, cliente_id: EMP, nome: `quando ${gatilho}`, gatilho, condicoes, ativo: true,
  acoes: acoes || [{ tipo: "criar_tarefa", titulo: `follow-up ${id}` }],
});

const tarefas = (sb) => sb.tabelas.crm_tarefas.map((t) => `${t.titulo}@${t.contato_id}`).sort();

// ---------------------------------------------------------------------------
// Disparo

test("curso concluído dispara uma vez por matrícula, na ficha, só nos últimos 7 dias", async () => {
  const sb = mundo({
    crm_automacoes: [automacao("curso_concluido")],
    crm_evento_curso_concluido: [
      { cliente_id: EMP, matricula_id: "m1", contato_id: "c1", responsavel_id: "juh", score: 40, turma_id: "t1", produto_id: "p1", concluida_em: atras(1) },
      { cliente_id: EMP, matricula_id: "m-antiga", contato_id: "c2", turma_id: "t1", produto_id: "p1", concluida_em: atras(30) },
      { cliente_id: "outra", matricula_id: "m-alheia", contato_id: "c3", turma_id: "t9", produto_id: "p9", concluida_em: atras(1) },
    ],
  });

  const r1 = await varrerAutomacoes(sb, AGORA);
  const r2 = await varrerAutomacoes(sb, AGORA); // a mesma janela de novo

  assert.equal(r1.curso_concluido, 1, "a de 30 dias atrás e a de outra empresa não entram");
  assert.equal(r2.curso_concluido, 1);
  assert.deepEqual(tarefas(sb), ["follow-up a-curso_concluido@c1"], "e a tarefa nasce uma vez só");
  assert.equal(sb.tabelas.crm_tarefas[0].negocio_id, null, "a tarefa é da pessoa, não de um negócio");
  assert.equal(sb.tabelas.crm_tarefas[0].responsavel_id, "juh", "e vai para o responsável da ficha");
});

test("NPS: cada automação pega a sua faixa de nota", async () => {
  const sb = mundo({
    crm_automacoes: [
      automacao("nps_registrado", { nota_minima: 9 }, null, "promotor"),
      automacao("nps_registrado", { nota_maxima: 6 }, null, "detrator"),
      automacao("nps_registrado", {}, null, "todos"),
    ],
    crm_evento_nps: [
      { cliente_id: EMP, nps_id: "n1", contato_id: "c1", nota: 10, turma_id: "t1", respondido_em: atras(1) },
      { cliente_id: EMP, nps_id: "n2", contato_id: "c2", nota: 8, turma_id: "t1", respondido_em: atras(1) },
      { cliente_id: EMP, nps_id: "n3", contato_id: "c3", nota: 0, turma_id: "t1", respondido_em: atras(2) },
    ],
  });

  await varrerAutomacoes(sb, AGORA);

  assert.deepEqual(tarefas(sb), [
    "follow-up detrator@c3",
    "follow-up promotor@c1",
    "follow-up todos@c1", "follow-up todos@c2", "follow-up todos@c3",
  ], "nota 0 conta (não é 'sem nota'), 8 não é promotor nem detrator");
});

test("NPS corrigido é um fato novo: dispara de novo, mas só uma vez por correção", async () => {
  const sb = mundo({
    crm_automacoes: [automacao("nps_registrado")],
    crm_evento_nps: [{ cliente_id: EMP, nps_id: "n1", contato_id: "c1", nota: 3, respondido_em: atras(2) }],
  });
  await varrerAutomacoes(sb, AGORA);
  await varrerAutomacoes(sb, AGORA);
  assert.equal(sb.tabelas.crm_tarefas.length, 1);

  sb.tabelas.crm_evento_nps[0].nota = 9; // a pessoa corrigiu
  sb.tabelas.crm_evento_nps[0].respondido_em = atras(0.5);
  await varrerAutomacoes(sb, AGORA);
  assert.equal(sb.tabelas.crm_tarefas.length, 2);
});

test("aluno parado: cada automação tem o seu número de dias, e a varredura traz o menor", async () => {
  const sb = mundo({
    crm_automacoes: [
      automacao("aluno_parado", { dias_parado: 14 }, null, "duas-semanas"),
      automacao("aluno_parado", { dias_parado: 30 }, null, "um-mes"),
    ],
    crm_evento_aluno_parado: [
      { cliente_id: EMP, matricula_id: "m1", contato_id: "c1", dias_parado: 10, ultima_atividade: atras(10) },
      { cliente_id: EMP, matricula_id: "m2", contato_id: "c2", dias_parado: 20, ultima_atividade: atras(20) },
      { cliente_id: EMP, matricula_id: "m3", contato_id: "c3", dias_parado: 40, ultima_atividade: atras(40) },
    ],
  });

  const r = await varrerAutomacoes(sb, AGORA);

  assert.equal(r.aluno_parado, 2, "o de 10 dias não passa nem do menor corte");
  assert.deepEqual(tarefas(sb), [
    "follow-up duas-semanas@c2", "follow-up duas-semanas@c3", "follow-up um-mes@c3",
  ]);
});

test("aluno que voltou e parou de novo é um fato novo; o mesmo parado não repete", async () => {
  const sb = mundo({
    crm_automacoes: [automacao("aluno_parado", { dias_parado: 14 })],
    crm_evento_aluno_parado: [{ cliente_id: EMP, matricula_id: "m1", contato_id: "c1", dias_parado: 15, ultima_atividade: atras(15) }],
  });
  await varrerAutomacoes(sb, AGORA);
  sb.tabelas.crm_evento_aluno_parado[0].dias_parado = 16; // um dia depois, mesma última atividade
  await varrerAutomacoes(sb, AGORA);
  assert.equal(sb.tabelas.crm_tarefas.length, 1, "o mesmo período parado não avisa todo dia");

  Object.assign(sb.tabelas.crm_evento_aluno_parado[0], { dias_parado: 15, ultima_atividade: atras(15.5) });
  await varrerAutomacoes(sb, AGORA);
  assert.equal(sb.tabelas.crm_tarefas.length, 2, "voltou a assistir (outra última atividade) e parou de novo");
});

test("contrato perto do fim: só de hoje até o prazo, e o prazo é por automação", async () => {
  const sb = mundo({
    crm_automacoes: [
      automacao("contrato_vencendo", { dias_para_fim: 30 }, null, "um-mes"),
      automacao("contrato_vencendo", { dias_para_fim: 7 }, null, "uma-semana"),
    ],
    crm_evento_contrato_vencendo: [
      { cliente_id: EMP, contrato_id: "k1", contato_id: "c1", dias_para_fim: 5, fim: "2026-12-09" },
      { cliente_id: EMP, contrato_id: "k2", contato_id: "c2", dias_para_fim: 25, fim: "2026-12-29" },
      { cliente_id: EMP, contrato_id: "k3", contato_id: "c3", dias_para_fim: 90, fim: "2027-03-04" },
      { cliente_id: EMP, contrato_id: "k4", contato_id: "c3", dias_para_fim: -2, fim: "2026-12-02" },
    ],
  });

  const r = await varrerAutomacoes(sb, AGORA);

  assert.equal(r.contrato_vencendo, 2, "o de 90 dias ainda não chegou, o de -2 já passou");
  assert.deepEqual(tarefas(sb), ["follow-up um-mes@c1", "follow-up um-mes@c2", "follow-up uma-semana@c1"]);

  // renovou: outra data de fim, outro fato
  sb.tabelas.crm_evento_contrato_vencendo[0] = { ...sb.tabelas.crm_evento_contrato_vencendo[0], fim: "2027-12-09", dias_para_fim: 5 };
  await varrerAutomacoes(sb, AGORA);
  assert.equal(sb.tabelas.crm_tarefas.length, 5, "contrato renovado e perto do fim de novo avisa de novo");
});

test("sem automação ligada, a varredura do ciclo de vida nem consulta os dados", async () => {
  const quebrado = { from() { throw new Error("não devia consultar"); } };
  const feitos = await varrerCiclo(quebrado, EMP, AGORA, async () => []);
  assert.deepEqual(feitos, { curso_concluido: 0, nps_registrado: 0, aluno_parado: 0, contrato_vencendo: 0 });
});

test("visão que o banco não tem vira erro, não 'ninguém a avisar'; e não derruba a varredura dos outros gatilhos", async () => {
  const consulta = () => {
    const q = new Proxy({}, {
      get: (_, k) => (k === "then"
        ? (ok) => ok({ data: null, error: { message: 'relation "crm_evento_nps" does not exist' } })
        : () => q),
    });
    return q;
  };
  await assert.rejects(
    () => varrerCiclo({ from: consulta }, EMP, AGORA, async () => [{ condicoes: {} }]),
    /crm_evento_curso_concluido: relation "crm_evento_nps" does not exist/,
  );

  // na varredura inteira o erro fica no log e o resto segue
  const sb = mundo({
    crm_automacoes: [automacao("nps_registrado"), automacao("contato_novo")],
    contatos: [{ id: "c1", cliente_id: EMP, etiquetas: [], criado_em: atras(0.1) }],
  });
  delete sb.tabelas.crm_evento_nps;
  const original = sb.from.bind(sb);
  sb.from = (nome) => (nome === "crm_evento_nps" ? consulta() : original(nome));
  const log = console.error;
  const linhas = [];
  console.error = (...a) => linhas.push(a.join(" "));
  try {
    const r = await varrerAutomacoes(sb, AGORA);
    assert.equal(r.contato_novo, 1, "o gatilho de contato novo rodou");
  } finally {
    console.error = log;
  }
  assert.ok(linhas.some((l) => /ciclo de vida/.test(l) && /crm_evento_nps/.test(l)), "e o erro apareceu no log");
});

// ---------------------------------------------------------------------------
// O que as ações fazem sem negócio

test("etiqueta e aviso vão para a ficha do contato", async () => {
  const sb = mundo({
    crm_automacoes: [automacao("curso_concluido", {}, [
      { tipo: "adicionar_etiqueta", etiqueta: "Ex-Aluno" },
      { tipo: "remover_etiqueta", etiqueta: "VIP" },
      { tipo: "notificar", texto: "Concluiu o curso" },
      { tipo: "criar_tarefa", titulo: "Pedir depoimento", dias_para_vencer: 3 },
    ])],
    crm_evento_curso_concluido: [{ cliente_id: EMP, matricula_id: "m1", contato_id: "c1", turma_id: "t1", produto_id: "p1", concluida_em: atras(1) }],
  });

  await varrerAutomacoes(sb, AGORA);

  assert.deepEqual(sb.tabelas.contatos.find((c) => c.id === "c1").etiquetas, ["aluno", "ex-aluno"]);
  assert.equal(sb.tabelas.crm_notas.length, 1);
  assert.equal(sb.tabelas.crm_notas[0].contato_id, "c1");
  assert.equal(sb.tabelas.crm_notas[0].negocio_id, null);
  assert.equal(sb.tabelas.crm_notas[0].texto, "Concluiu o curso");
  assert.equal(sb.tabelas.crm_tarefas[0].titulo, "Pedir depoimento");
  const execucao = sb.tabelas.crm_automacao_execucoes[0];
  assert.deepEqual(execucao.resultado.acoes, [
    "adicionar_etiqueta:contato", "remover_etiqueta:contato", "notificar", "criar_tarefa",
  ]);
});

test("a ação de mensagem fica só registrada, como em todo gatilho", async () => {
  const sb = mundo({
    crm_automacoes: [automacao("nps_registrado", {}, [{ tipo: "enviar_mensagem", texto: "Obrigada!" }])],
    crm_evento_nps: [{ cliente_id: EMP, nps_id: "n1", contato_id: "c1", nota: 10, respondido_em: atras(1) }],
  });
  await varrerAutomacoes(sb, AGORA);
  assert.deepEqual(sb.tabelas.crm_automacao_execucoes[0].resultado.acoes, ["enviar_mensagem:registrado"]);
});

// ---------------------------------------------------------------------------
// Ao salvar

const novo = (sb, corpo) => salvarAutomacao(sb, EMP, { nome: "teste", acoes: [{ tipo: "criar_tarefa", titulo: "x" }], ...corpo });

test("os quatro gatilhos são aceitos, e os antigos continuam todos lá", () => {
  for (const g of ["contato_novo", "negocio_novo", "etapa_mudou", "etiqueta_mudou", "responsavel_mudou",
    "sem_interacao", "tarefa_vencida", "venda_ganha", "venda_perdida", "score_atingido",
    "curso_concluido", "nps_registrado", "aluno_parado", "contrato_vencendo"]) {
    assert.ok(GATILHOS.includes(g), g);
  }
});

test("ao salvar, o prazo que a tela mostra como padrão passa a valer de verdade", async () => {
  const sb = mundo();
  assert.deepEqual((await novo(sb, { gatilho: "aluno_parado" })).condicoes, { dias_parado: 14 });
  assert.deepEqual((await novo(sb, { gatilho: "contrato_vencendo" })).condicoes, { dias_para_fim: 30 });
  assert.deepEqual((await novo(sb, { gatilho: "aluno_parado", condicoes: { dias_parado: "21", score_minimo: "" } })).condicoes,
    { dias_parado: 21 }, "texto da tela vira número e campo vazio some");
  assert.deepEqual((await novo(sb, { gatilho: "nps_registrado", condicoes: { nota_minima: "9" } })).condicoes, { nota_minima: 9 });
  assert.deepEqual((await novo(sb, { gatilho: "nps_registrado", condicoes: { nota_maxima: 0 } })).condicoes, { nota_maxima: 0 },
    "nota 0 é uma faixa válida, e não 'vazio'");
});

test("ao salvar, recusa condição que nunca bateria para esse gatilho", async () => {
  const sb = mundo();
  await assert.rejects(() => novo(sb, { gatilho: "curso_concluido", condicoes: { etapa_id: "e1" } }), /"etapa_id" não vale para "Curso concluído"/);
  await assert.rejects(() => novo(sb, { gatilho: "nps_registrado", condicoes: { prioridade: "alta" } }), /não vale/);
  await assert.rejects(() => novo(sb, { gatilho: "contrato_vencendo", condicoes: { dias_parado: 5 } }), /não vale/);
  assert.equal(sb.tabelas.crm_automacoes.length, 0, "nada foi gravado");
});

test("ao salvar, confere faixa e ordem dos números", async () => {
  const sb = mundo();
  await assert.rejects(() => novo(sb, { gatilho: "nps_registrado", condicoes: { nota_minima: 11 } }), /de 0 a 10/);
  await assert.rejects(() => novo(sb, { gatilho: "nps_registrado", condicoes: { nota_minima: 4.5 } }), /inteiro/);
  await assert.rejects(() => novo(sb, { gatilho: "nps_registrado", condicoes: { nota_minima: "abc" } }), /inteiro/);
  await assert.rejects(() => novo(sb, { gatilho: "nps_registrado", condicoes: { nota_minima: 9, nota_maxima: 6 } }), /mínima não pode passar da máxima/);
  await assert.rejects(() => novo(sb, { gatilho: "aluno_parado", condicoes: { dias_parado: 0 } }), /de 1 a 365/);
  await assert.rejects(() => novo(sb, { gatilho: "contrato_vencendo", condicoes: { dias_para_fim: -1 } }), /de 0 a 365/);
});

test("ao salvar, recusa ação do negócio em gatilho de pessoa, e deixa as do funil como estavam", async () => {
  const sb = mundo();
  await assert.rejects(
    () => novo(sb, { gatilho: "curso_concluido", acoes: [{ tipo: "mover_etapa", etapa_id: "e1" }] }),
    /"mover_etapa" é do negócio/,
  );
  await assert.rejects(
    () => novo(sb, { gatilho: "aluno_parado", acoes: [{ tipo: "criar_tarefa", titulo: "x" }, { tipo: "atualizar_campo", campo: "valor", valor: "1" }] }),
    /"atualizar_campo" é do negócio/,
  );
  const antigo = await novo(sb, {
    gatilho: "etapa_mudou", condicoes: { etapa_id: "e1", prioridade: "alta" },
    acoes: [{ tipo: "mover_etapa", etapa_id: "e2" }],
  });
  assert.deepEqual(antigo.condicoes, { etapa_id: "e1", prioridade: "alta" }, "gatilho do funil não mudou");
});

test("editar uma automação de ciclo de vida passa pela mesma conferência", async () => {
  const sb = mundo();
  const a = await novo(sb, { gatilho: "aluno_parado", condicoes: { dias_parado: 7 } });
  const b = await salvarAutomacao(sb, EMP, { id: a.id, nome: "renomeada", gatilho: "aluno_parado", condicoes: { dias_parado: 10 }, acoes: a.acoes });
  assert.deepEqual(b.condicoes, { dias_parado: 10 });
  await assert.rejects(
    () => salvarAutomacao(sb, EMP, { id: a.id, nome: "x", gatilho: "aluno_parado", condicoes: { dias_parado: 999 }, acoes: a.acoes }),
    /de 1 a 365/,
  );
});
