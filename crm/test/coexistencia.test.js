// Coexistência: o que a equipe escreve pelo celular entra no CRM e tira a IA da conversa.

import test from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, {
  SESSION_SECRET: "segredo-local-de-teste",
  SUPABASE_URL: "https://supabase.invalid",
  SUPABASE_SECRET_KEY: "chave-local-de-teste",
});

const { bancoDeMentira } = await import("./bancoMemoria.js");
const { tratarEcos } = await import("../api/_coexistencia.js");
const { usarBanco } = await import("../api/_db.js");

const EMP = "cli";
const tenant = { cliente: { id: EMP, slug: "ousadia" } };

function mundo(extra = {}) {
  return bancoDeMentira({
    clientes: [{ id: EMP, slug: "ousadia", ativo: true }],
    conversas: [], mensagens: [], atendimentos: [], atendentes: [], contatos: [],
    ...extra,
  }, { unicos: { conversas: [["cliente_id", "canal", "contato"]] } });
}

const eco = (extra = {}) => ({
  from: "5593988880000", to: "5593999991234", id: "wamid.E1", timestamp: "1764720000",
  type: "text", text: { body: "Oi, Bia! Aqui é a Juh." }, ...extra,
});

test("mensagem enviada pelo celular vira saída na conversa e põe a conversa em modo humano", async (t) => {
  const sb = mundo();
  usarBanco(sb);
  t.after(() => usarBanco(null));

  await tratarEcos(sb, tenant, [eco()]);

  const [c] = sb.tabelas.conversas;
  assert.equal(c.contato, "5593999991234");
  assert.equal(c.modo, "humano");
  assert.equal(c.assumido_por, "celular");
  const [m] = sb.tabelas.mensagens;
  assert.equal(m.direcao, "saida");
  assert.equal(m.wa_message_id, "wamid.E1");
  assert.equal(m.conteudo[0].text, "Oi, Bia! Aqui é a Juh.");
});

test("o mesmo eco reenviado não duplica a mensagem", async (t) => {
  const sb = mundo();
  usarBanco(sb);
  t.after(() => usarBanco(null));

  await tratarEcos(sb, tenant, [eco()]);
  await tratarEcos(sb, tenant, [eco()]);
  assert.equal(sb.tabelas.mensagens.length, 1);
  assert.equal(sb.tabelas.conversas.length, 1);
});

test("mídia enviada pelo celular fica marcada pelo tipo", async (t) => {
  const sb = mundo();
  usarBanco(sb);
  t.after(() => usarBanco(null));

  await tratarEcos(sb, tenant, [eco({ id: "wamid.E2", type: "image", text: undefined, image: { caption: "Edital" } })]);
  assert.equal(sb.tabelas.mensagens[0].conteudo[0].text, "[image] Edital");
});

// ---------------------------------------------------------------------------
// Histórico e contatos do celular

const { tratarHistorico, tratarContatosDoCelular } = await import("../api/_historico.js");

const bloco = (msgs, extra = {}) => [{
  metadata: { phase: 1, chunk_order: 1, progress: 10 },
  threads: [{ id: "5593999991234", messages: msgs }], ...extra,
}];

const hm = (id, de, ts, extra = {}) => ({
  from: de, id, timestamp: String(ts), type: "text", text: { body: `msg ${id}` },
  history_context: { status: "READ" }, ...extra,
});

test("histórico entra com a data original, na direção certa, sem criar negócio nem mexer na IA", async () => {
  const sb = mundo({ crm_negocios: [] });
  const r = await tratarHistorico(sb, tenant, bloco([
    hm("h1", "5593999991234", 1700000000),
    hm("h2", "5593988880000", 1700000100),
  ]));

  assert.deepEqual(r, { conversas: 1, mensagens: 2, repetidas: 0 });
  const [c] = sb.tabelas.conversas;
  assert.equal(c.modo ?? "ia", "ia", "histórico não tira a IA nem põe humano");
  assert.equal(c.ultima_em, new Date(1700000100 * 1000).toISOString(), "a conversa tem a data da última mensagem, não a de hoje");
  const [a, b] = sb.tabelas.mensagens;
  assert.equal(a.direcao, "entrada");
  assert.equal(b.direcao, "saida");
  assert.equal(b.status, "lida");
  assert.equal(a.criado_em, new Date(1700000000 * 1000).toISOString());
  assert.equal(sb.tabelas.crm_negocios.length, 0);
});

test("o mesmo bloco de histórico reenviado não duplica", async () => {
  const sb = mundo();
  const msgs = bloco([hm("h1", "5593999991234", 1700000000)]);
  await tratarHistorico(sb, tenant, msgs);
  const r = await tratarHistorico(sb, tenant, msgs);
  assert.equal(r.repetidas, 1);
  assert.equal(sb.tabelas.mensagens.length, 1);
});

test("histórico antigo não recua a data de uma conversa que já teve mensagem mais nova", async () => {
  const recente = "2026-12-01T10:00:00.000Z";
  const sb = mundo({ conversas: [{ id: "c1", cliente_id: EMP, canal: "whatsapp", contato: "5593999991234", ultima_em: recente }] });
  await tratarHistorico(sb, tenant, bloco([hm("h1", "5593999991234", 1700000000)]));
  assert.equal(sb.tabelas.conversas[0].ultima_em, recente);
});

test("compartilhamento de histórico recusado não quebra nada", async () => {
  const sb = mundo();
  const r = await tratarHistorico(sb, tenant, [{ errors: [{ code: 2593109, title: "History sharing declined" }] }]);
  assert.equal(r.mensagens, 0);
});

test("contatos do celular entram uma vez e não sobrescrevem nome existente", async () => {
  const sb = mundo({ contatos: [{ id: "k1", cliente_id: EMP, telefone_e164: "+5593999991234", nome: "Bia (CRM)" }] });
  const estados = [
    { type: "contact", action: "add", contact: { full_name: "Bia Celular", phone_number: "+55 93 99999-1234" } },
    { type: "contact", action: "add", contact: { full_name: "Caio", phone_number: "+55 93 98888-7777" } },
    { type: "contact", action: "remove", contact: { full_name: "Zé", phone_number: "+55 93 97777-0000" } },
  ];
  const r = await tratarContatosDoCelular(sb, tenant, estados);
  assert.equal(r.criados, 1);
  assert.equal(sb.tabelas.contatos.length, 2);
  assert.equal(sb.tabelas.contatos.find((c) => c.id === "k1").nome, "Bia (CRM)");
});
