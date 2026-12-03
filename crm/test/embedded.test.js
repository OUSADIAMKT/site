// Cadastro Incorporado do WhatsApp: code -> token, conferência, assinatura do
// app na conta e pedido de sincronização. Falha nos dois últimos vira aviso.

import test from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, {
  SESSION_SECRET: "segredo-local-de-teste",
  SUPABASE_URL: "https://supabase.invalid",
  SUPABASE_SECRET_KEY: "chave-local-de-teste",
});

const { concluirCadastro } = await import("../api/_embedded.js");

const CFG = { appId: "123", appSecret: "segredo" };
const ENTRADA = { code: "C1", waba_id: "W1", phone_number_id: "P1" };

function meta(falhar = []) {
  const chamadas = [];
  const fetchFn = async (url, op = {}) => {
    const u = new URL(url);
    chamadas.push({ caminho: u.pathname.replace(/^\/v[\d.]+\//, ""), metodo: op.method, auth: op.headers?.Authorization, corpo: op.body, consulta: u.search });
    const caminho = chamadas.at(-1).caminho;
    if (falhar.some((f) => caminho.includes(f))) {
      return { ok: false, status: 400, json: async () => ({ error: { message: "recusado" } }) };
    }
    const corpo = caminho === "oauth/access_token" ? { access_token: "TOK" }
      : caminho === "P1" ? { display_phone_number: "+55 93 98888-0000", verified_name: "Juliana Araujo", platform_type: "CLOUD_API" }
      : { success: true };
    return { ok: true, status: 200, json: async () => corpo };
  };
  return { chamadas, fetchFn };
}

test("fluxo completo: token, conferência, assinatura e as duas sincronizações", async () => {
  const { chamadas, fetchFn } = meta();
  const r = await concluirCadastro(ENTRADA, { ...CFG, fetchFn });

  assert.equal(r.token, "TOK");
  assert.equal(r.numero, "5593988880000");
  assert.equal(r.nome, "Juliana Araujo");
  assert.deepEqual(r.avisos, []);
  assert.deepEqual(chamadas.map((c) => c.caminho), [
    "oauth/access_token", "P1", "W1/subscribed_apps", "P1/smb_app_data", "P1/smb_app_data",
  ]);
  assert.ok(chamadas[0].consulta.includes("code=C1"));
  assert.equal(chamadas[1].auth, "Bearer TOK");
  assert.deepEqual(chamadas.slice(3).map((c) => JSON.parse(c.corpo).sync_type), ["smb_app_state_sync", "history"]);
});

test("falha ao assinar ou sincronizar não derruba o cadastro, vira aviso", async () => {
  const { fetchFn } = meta(["subscribed_apps", "smb_app_data"]);
  const r = await concluirCadastro(ENTRADA, { ...CFG, fetchFn });
  assert.equal(r.token, "TOK");
  assert.equal(r.avisos.length, 3);
  assert.match(r.avisos[0], /assinar o app/);
});

test("code recusado ou dados faltando interrompem", async () => {
  const { fetchFn } = meta(["oauth"]);
  await assert.rejects(concluirCadastro(ENTRADA, { ...CFG, fetchFn }), /recusado/);
  await assert.rejects(concluirCadastro({ code: "C1" }, { ...CFG, fetchFn }), /não devolveu/);
  await assert.rejects(concluirCadastro(ENTRADA, { fetchFn }), /META_APP_ID/);
});
