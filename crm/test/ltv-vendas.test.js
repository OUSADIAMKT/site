// Fase 2 da unificação: a venda da HeroSpark chega ao LTV (pedido, pagamento,
// matrícula, estorno) sem nunca derrubar o funil, e o disparo e o contato
// respeitam ficha mesclada e anonimizada.
//
// As funções do banco (crm_registrar_venda/estorno) têm teste próprio em
// PGlite, em ltv-banco.test.js. Aqui o banco é o dublê em memória e o `rpc`
// só registra com que argumentos foi chamado, que é o contrato entre o código
// e o SQL.

import test from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, {
  SESSION_SECRET: "segredo-local-de-teste",
  SUPABASE_URL: "https://supabase.invalid",
  SUPABASE_SECRET_KEY: "chave-local-de-teste",
  VENDAS_CHAVE: "chave-de-vendas-de-teste",
});

const { bancoDeMentira } = await import("./bancoMemoria.js");
const { processarVenda } = await import("../api/_vendas.js");
const { refazerLtv, turmaAbertaDoProduto } = await import("../api/_ltv.js");
const { publicoDo } = await import("../api/_crm.js");

const EMP = "cli";

function mundo(extra = {}, rpc = null) {
  const chamadas = [];
  const stubs = rpc || {
    crm_registrar_venda: (_t, args) => { chamadas.push(["venda", args]); return `ped-${chamadas.length}`; },
    crm_registrar_estorno: (_t, args) => { chamadas.push(["estorno", args]); return `ped-${chamadas.length}`; },
  };
  const sb = bancoDeMentira({
    clientes: [{ id: EMP, slug: "ousadia", ativo: true }],
    crm_funis: [{ id: "f", cliente_id: EMP, ativo: true, entrada_automatica: true, ordem: 0 }],
    crm_etapas: [
      { id: "e-novo", cliente_id: EMP, funil_id: "f", nome: "Novo lead", tipo: "aberta", ordem: 0 },
      { id: "e-ganho", cliente_id: EMP, funil_id: "f", nome: "Matriculado", tipo: "ganho", ordem: 4 },
      { id: "e-perdido", cliente_id: EMP, funil_id: "f", nome: "Perdido", tipo: "perdido", ordem: 5 },
    ],
    crm_produtos: [{ id: "p-ugc", cliente_id: EMP, nome: "Momento UGC", valor: 497, responsavel_id: "juh", herospark_ids: ["9"], funil_id: null }],
    crm_turmas: [], crm_negocios: [], crm_notas: [], contatos: [], crm_historico: [], crm_automacoes: [],
    crm_tarefas: [], crm_negocio_produtos: [], vendas_eventos: [],
    ...extra,
  }, { unicos: { vendas_eventos: [["cliente_id", "fonte", "id_externo", "status_venda"]] }, rpc: stubs });
  return { sb, chamadas };
}

const evento = (sb, bruto, extra = {}) => {
  const ev = {
    id: `ev-${sb.tabelas.vendas_eventos.length + 1}`, cliente_id: EMP, fonte: "herospark",
    estado: "recebido", recebido_em: "2026-12-01T12:00:00.000Z", bruto, ...extra,
  };
  sb.tabelas.vendas_eventos.push(ev);
  return ev.id;
};

const aprovada = (extra = {}) => ({
  status: "approved", transaction: "T1",
  buyer: { name: "Ana", email: "ana@x.com", phone: "11999990000" },
  product: { id: 9, name: "Momento UGC" }, price: 497, ...extra,
});

const reembolsada = (extra = {}) => aprovada({ status: "refunded", ...extra });

const eventoDe = (sb, id) => sb.tabelas.vendas_eventos.find((e) => e.id === id);

// ---------------------------------------------------------------------------
// Venda aprovada

test("venda aprovada registra pedido e pagamento no LTV com os dados da venda", async () => {
  const { sb, chamadas } = mundo();
  const id = evento(sb, aprovada());
  const r = await processarVenda(sb, id);

  assert.equal(r.estado, "processado");
  assert.equal(chamadas.length, 1);
  const [tipo, a] = chamadas[0];
  const negocio = sb.tabelas.crm_negocios[0];
  const contato = sb.tabelas.contatos[0];
  assert.equal(tipo, "venda");
  assert.equal(a.p_cliente, EMP);
  assert.equal(a.p_contato, contato.id, "o contato é o do negócio, criado pelo telefone");
  assert.equal(negocio.contato_id, contato.id);
  assert.equal(a.p_negocio, negocio.id);
  assert.equal(a.p_valor, 497);
  assert.equal(a.p_plataforma, "herospark");
  assert.equal(a.p_id_externo, "T1");
  assert.equal(a.p_produto, "p-ugc");
  assert.equal(a.p_pago_em, "2026-12-01T12:00:00.000Z");
  assert.equal(a.p_ator, "HeroSpark");
  assert.equal(eventoDe(sb, id).erro ?? null, null, "sem erro quando o LTV aceitou");
});

test("a venda matricula na única turma aberta do produto", async () => {
  const { sb, chamadas } = mundo({
    crm_turmas: [
      { id: "t-velha", cliente_id: EMP, produto_id: "p-ugc", nome: "Turma 1", status: "concluida" },
      { id: "t-nova", cliente_id: EMP, produto_id: "p-ugc", nome: "Turma 2", status: "planejada" },
      { id: "t-outra", cliente_id: EMP, produto_id: "p-outro", nome: "Outra", status: "planejada" },
      { id: "t-alheia", cliente_id: "outro-cliente", produto_id: "p-ugc", nome: "Alheia", status: "planejada" },
    ],
  });
  await processarVenda(sb, evento(sb, aprovada()));
  assert.equal(chamadas[0][1].p_turma, "t-nova");
});

test("com duas turmas abertas, ou nenhuma, não adivinha a turma", async () => {
  const duas = mundo({
    crm_turmas: [
      { id: "t1", cliente_id: EMP, produto_id: "p-ugc", nome: "A", status: "planejada" },
      { id: "t2", cliente_id: EMP, produto_id: "p-ugc", nome: "B", status: "em_andamento" },
    ],
  });
  await processarVenda(duas.sb, evento(duas.sb, aprovada()));
  assert.equal(duas.chamadas[0][1].p_turma, null);

  const nenhuma = mundo();
  await processarVenda(nenhuma.sb, evento(nenhuma.sb, aprovada()));
  assert.equal(nenhuma.chamadas[0][1].p_turma, null);

  assert.equal(await turmaAbertaDoProduto(nenhuma.sb, EMP, null), null);
});

test("produto ainda não cadastrado entra no LTV mesmo assim, sem item", async () => {
  const { sb, chamadas } = mundo({ crm_produtos: [] });
  const id = evento(sb, aprovada());
  await processarVenda(sb, id);
  assert.equal(chamadas.length, 1);
  assert.equal(chamadas[0][1].p_produto, null);
  assert.equal(chamadas[0][1].p_valor, 497);
  assert.equal(eventoDe(sb, id).estado, "processado");
});

test("reenvio do mesmo evento não registra de novo", async () => {
  const { sb, chamadas } = mundo();
  await processarVenda(sb, evento(sb, aprovada()));
  const r = await processarVenda(sb, evento(sb, aprovada()));
  assert.equal(r.repetido, true);
  assert.equal(chamadas.length, 1);
});

test("se o LTV falhar, o funil anda do mesmo jeito e o motivo fica no evento", async () => {
  // Sem rpc nenhuma: é o que acontece com o código novo e o banco sem a 05.
  const { sb } = mundo({}, {});
  const id = evento(sb, aprovada());
  const r = await processarVenda(sb, id);

  assert.equal(r.estado, "processado");
  assert.equal(sb.tabelas.crm_negocios[0].situacao, "ganho");
  const ev = eventoDe(sb, id);
  assert.equal(ev.estado, "processado");
  assert.match(ev.erro, /^LTV: /);
});

test("se o rpc estourar a exceção, também não derruba a venda", async () => {
  const { sb } = mundo({}, {
    crm_registrar_venda: () => { throw new Error("conexão caiu"); },
  });
  const id = evento(sb, aprovada());
  const r = await processarVenda(sb, id);
  assert.equal(r.estado, "processado");
  assert.equal(eventoDe(sb, id).erro, "LTV: conexão caiu");
});

test("comprador só com e-mail (sem telefone, sem ficha) fica sem LTV, dito no evento", async () => {
  const { sb, chamadas } = mundo();
  const id = evento(sb, { status: "approved", transaction: "T2", buyer: { name: "Bia", email: "bia@x.com" },
    product: { id: 9, name: "Momento UGC" }, price: 100 });
  const r = await processarVenda(sb, id);
  assert.equal(r.estado, "processado");
  assert.equal(chamadas.length, 0);
  assert.equal(eventoDe(sb, id).erro, "LTV: negócio sem contato");
});

test("venda sem valor não vira receita zero", async () => {
  const { sb, chamadas } = mundo();
  const id = evento(sb, aprovada({ price: undefined }));
  await processarVenda(sb, id);
  assert.equal(chamadas.length, 0);
  assert.equal(eventoDe(sb, id).erro, "LTV: venda sem valor");
});

// ---------------------------------------------------------------------------
// Reembolso

test("reembolso estorna no LTV, com a plataforma e a transação da venda", async () => {
  const { sb, chamadas } = mundo();
  await processarVenda(sb, evento(sb, aprovada()));
  const id = evento(sb, reembolsada(), { recebido_em: "2026-12-03T09:00:00.000Z" });
  const r = await processarVenda(sb, id);

  assert.equal(r.estado, "processado");
  assert.equal(chamadas.length, 2);
  const [tipo, a] = chamadas[1];
  assert.equal(tipo, "estorno");
  assert.deepEqual(a, {
    p_cliente: EMP, p_plataforma: "herospark", p_id_externo: "T1",
    p_em: "2026-12-03T09:00:00.000Z", p_ator: "HeroSpark",
  });
  assert.equal(sb.tabelas.crm_negocios[0].situacao, "perdido", "o funil continua andando como antes");
});

test("reembolso de venda que está no LTV mas sem negócio no funil é processado", async () => {
  const { sb } = mundo();
  const id = evento(sb, reembolsada());
  const r = await processarVenda(sb, id);
  assert.equal(r.estado, "processado");
  assert.equal(eventoDe(sb, id).negocio_id ?? null, null);
});

test("reembolso de venda que nunca existiu continua ignorado", async () => {
  const { sb } = mundo({}, {
    crm_registrar_estorno: () => null, // o banco devolve null quando a venda nunca foi registrada
    crm_registrar_venda: () => "x",
  });
  const id = evento(sb, reembolsada());
  const r = await processarVenda(sb, id);
  assert.equal(r.estado, "ignorado");
  assert.equal(eventoDe(sb, id).erro, "reembolso sem venda correspondente no CRM");
});

test("falha no estorno não impede o negócio de ir para perdido", async () => {
  const { sb } = mundo({}, {
    crm_registrar_venda: () => "ped",
    crm_registrar_estorno: () => { throw new Error("banco fora"); },
  });
  await processarVenda(sb, evento(sb, aprovada()));
  const id = evento(sb, reembolsada());
  const r = await processarVenda(sb, id);
  assert.equal(r.estado, "processado");
  assert.equal(sb.tabelas.crm_negocios[0].situacao, "perdido");
  assert.equal(eventoDe(sb, id).erro, "LTV: banco fora");
});

// ---------------------------------------------------------------------------
// Reprocessamento

function comFalhas() {
  const { sb, chamadas } = mundo({
    crm_negocios: [{ id: "n1", cliente_id: EMP, contato_id: "c1" }],
    vendas_eventos: [
      { id: "a", cliente_id: EMP, fonte: "herospark", estado: "processado", status_venda: "aprovada", id_externo: "T9",
        valor: "497.00", produto_id: "p-ugc", negocio_id: "n1", recebido_em: "2026-12-01T10:00:00Z", erro: "LTV: rpc desconhecida" },
      { id: "r", cliente_id: EMP, fonte: "herospark", estado: "processado", status_venda: "reembolsada", id_externo: "T9",
        negocio_id: "n1", recebido_em: "2026-12-02T10:00:00Z", erro: "LTV: banco fora" },
      { id: "outro", cliente_id: EMP, fonte: "herospark", estado: "ignorado", status_venda: "aprovada", id_externo: "T0",
        recebido_em: "2026-12-01T09:00:00Z", erro: "sem e-mail nem telefone do comprador" },
      { id: "limpo", cliente_id: EMP, fonte: "herospark", estado: "processado", status_venda: "aprovada", id_externo: "T5",
        recebido_em: "2026-12-01T09:30:00Z", erro: null },
    ],
  });
  return { sb, chamadas };
}

test("reprocessar sem confirmar só mostra o que falhou no LTV", async () => {
  const { sb, chamadas } = comFalhas();
  const itens = await refazerLtv(sb);
  assert.deepEqual(itens.map((i) => i.id), ["a", "r"], "só os erros do LTV, em ordem");
  assert.equal(chamadas.length, 0);
  assert.equal(eventoDe(sb, "a").erro, "LTV: rpc desconhecida");
});

test("reprocessar com confirmar refaz o registro e limpa o erro", async () => {
  const { sb, chamadas } = comFalhas();
  const itens = await refazerLtv(sb, { confirmar: true });

  assert.deepEqual(itens.map((i) => i.ok), [true, true]);
  const [venda, estorno] = chamadas;
  assert.equal(venda[0], "venda");
  assert.equal(venda[1].p_contato, "c1", "o contato vem do negócio do evento");
  assert.equal(venda[1].p_valor, 497, "o valor volta de texto para número");
  assert.equal(venda[1].p_produto, "p-ugc");
  assert.equal(venda[1].p_id_externo, "T9");
  assert.equal(venda[1].p_ator, "reprocessamento");
  assert.equal(estorno[0], "estorno");
  assert.equal(estorno[1].p_id_externo, "T9");
  assert.equal(eventoDe(sb, "a").erro, null);
  assert.equal(eventoDe(sb, "r").erro, null);
  assert.equal(eventoDe(sb, "outro").erro, "sem e-mail nem telefone do comprador", "erro de outra natureza fica como está");
});

test("reprocessar que volta a falhar mantém o erro, agora com o motivo novo", async () => {
  const { sb } = comFalhas();
  sb.rpc = async () => { throw new Error("ainda fora do ar"); };
  const itens = await refazerLtv(sb, { confirmar: true });
  assert.deepEqual(itens.map((i) => i.ok), [false, false]);
  assert.equal(eventoDe(sb, "a").erro, "LTV: ainda fora do ar");
});

// ---------------------------------------------------------------------------
// Contato mesclado e anonimizado

test("venda de telefone cuja ficha foi mesclada cai na ficha que ficou", async () => {
  const { sb, chamadas } = mundo({
    contatos: [
      { id: "c-velho", cliente_id: EMP, telefone_e164: "+5511999990000", nome: "Ana", mesclado_em_id: "c-meio" },
      { id: "c-meio", cliente_id: EMP, telefone_e164: "+5511888880000", nome: "Ana", mesclado_em_id: "c-vivo" },
      { id: "c-vivo", cliente_id: EMP, telefone_e164: "+5511777770000", nome: "Ana Souza", mesclado_em_id: null },
    ],
  });
  await processarVenda(sb, evento(sb, aprovada()));
  assert.equal(sb.tabelas.crm_negocios[0].contato_id, "c-vivo");
  assert.equal(chamadas[0][1].p_contato, "c-vivo");
  assert.equal(sb.tabelas.contatos.length, 3, "não cria ficha nova");
});

test("o público do disparo não inclui ficha mesclada nem anonimizada", async () => {
  const { sb } = mundo({
    contatos: [
      { id: "ok", cliente_id: EMP, telefone_e164: "+5511900000001", opt_out: false },
      { id: "saiu", cliente_id: EMP, telefone_e164: "+5511900000002", opt_out: true },
      { id: "mesclado", cliente_id: EMP, telefone_e164: "+5511900000003", opt_out: false, mesclado_em_id: "ok" },
      { id: "anonimo", cliente_id: EMP, telefone_e164: "anonimizado:x", opt_out: false, anonimizado_em: "2026-12-01T00:00:00Z" },
      { id: "alheio", cliente_id: "outro-cliente", telefone_e164: "+5511900000009", opt_out: false },
    ],
  });
  const publico = await publicoDo(sb, EMP);
  assert.deepEqual(publico.map((c) => c.id), ["ok"]);
});
