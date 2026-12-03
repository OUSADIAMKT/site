// A IA lê foto e PDF: só o que o modelo entende, com limite de tamanho, e o
// binário vai ao modelo uma vez só, sem entrar no histórico gravado.

import test from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, {
  SESSION_SECRET: "segredo-local-de-teste",
  SUPABASE_URL: "https://supabase.invalid",
  SUPABASE_SECRET_KEY: "chave-local-de-teste",
  ANTHROPIC_API_KEY: "chave-de-teste",
});

const { anexoLegivel, baixarParaIA, blocosDosAnexos } = await import("../api/_anexoIA.js");
const { responder, usarAnthropic } = await import("../api/_agente.js");

test("só foto e PDF são legíveis; o resto vai para a equipe", () => {
  assert.deepEqual(anexoLegivel({ type: "image", image: { id: "m1", mime_type: "image/jpeg" } }),
    { tipo: "image", id: "m1", mime: "image/jpeg" });
  assert.equal(anexoLegivel({ type: "document", document: { id: "m2", mime_type: "application/pdf" } })?.tipo, "document");
  assert.equal(anexoLegivel({ type: "document", document: { id: "m3", filename: "Edital.PDF" } })?.tipo, "document");
  assert.equal(anexoLegivel({ type: "document", document: { id: "m4", mime_type: "application/zip" } }), null);
  for (const type of ["video", "sticker", "audio", "location"]) {
    assert.equal(anexoLegivel({ type, [type]: { id: "x" } }), null, type);
  }
  assert.equal(anexoLegivel({ type: "image", image: {} }), null, "sem id não há o que baixar");
});

test("baixa e confere tipo e tamanho", async () => {
  const ok = await baixarParaIA({}, { tipo: "image", id: "m1" },
    async () => ({ conteudo: Buffer.from("abc"), mime: "image/png" }));
  assert.deepEqual(ok, { tipo: "image", mime: "image/png", base64: Buffer.from("abc").toString("base64") });

  await assert.rejects(baixarParaIA({}, { tipo: "image", id: "m1" },
    async () => ({ conteudo: Buffer.alloc(6 * 1024 * 1024), mime: "image/jpeg" })), /limite/);
  await assert.rejects(baixarParaIA({}, { tipo: "image", id: "m1" },
    async () => ({ conteudo: Buffer.from("x"), mime: "image/heic" })), /heic/);
  await assert.rejects(baixarParaIA({}, { tipo: "document", id: "m1" },
    async () => ({ conteudo: Buffer.from("x"), mime: "application/zip" })), /zip/);
});

test("os blocos têm o formato da API", () => {
  const [img, pdf] = blocosDosAnexos([
    { tipo: "image", mime: "image/png", base64: "AAA" },
    { tipo: "document", mime: "application/pdf", base64: "BBB" },
  ]);
  assert.deepEqual(img, { type: "image", source: { type: "base64", media_type: "image/png", data: "AAA" } });
  assert.deepEqual(pdf, { type: "document", source: { type: "base64", media_type: "application/pdf", data: "BBB" } });
});

test("o modelo recebe o arquivo, e o histórico gravado fica só com o texto", async () => {
  const chamadas = [];
  usarAnthropic({ messages: { create: async (p) => {
    chamadas.push(p);
    return { stop_reason: "end_turn", content: [{ type: "text", text: "Vi a foto!" }], usage: { input_tokens: 1, output_tokens: 1 } };
  } } });

  const ctx = {
    cliente: { id: "c" }, config: {}, midias: [], profissionais: [], links: [],
    conversa: { id: "v" }, canal: { emBaloes: async () => {}, texto: async () => {} }, enviouAlgo: false,
  };
  const r = await responder(ctx, [], "(enviou uma foto)", [{ tipo: "image", mime: "image/png", base64: "AAA" }]);

  const ultima = chamadas[0].messages.at(-1);
  assert.equal(ultima.content[0].type, "image");
  assert.equal(ultima.content.at(-1).text, "(enviou uma foto)");
  assert.equal(r.historicoNovo[0].content, "(enviou uma foto)", "sem binário no histórico");
  usarAnthropic(null);
});
