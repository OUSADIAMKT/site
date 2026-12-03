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
    conversas: [], mensagens: [], atendimentos: [], atendentes: [],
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
