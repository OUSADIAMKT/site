// Interruptor da IA na tela de Clientes: o operador liga e desliga a IA do
// cliente inteiro (`clientes.ia_pausada`). Antes só dava pelo banco, à mão.
// De carona: a lista passa a dizer "conectado" quando o número está em
// `canais`, que é onde o Cadastro Incorporado da Meta grava.

import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

Object.assign(process.env, {
  SESSION_SECRET: "segredo-local-de-teste",
  SUPABASE_URL: "https://supabase.invalid",
  SUPABASE_SECRET_KEY: "chave-local-de-teste",
});

const { gerarToken } = await import("../api/_painel.js");
const { default: painelClientes } = await import("../api/painel-clientes.js");

const u = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const EMP = u(1);
const EU = u(77);

function dublo() {
  const saiu = [];
  const falso = async (url, opcoes = {}) => {
    const x = new URL(String(url));
    const metodo = opcoes.method || "GET";
    const tabela = x.pathname.replace("/rest/v1/", "");
    saiu.push({ tabela, metodo, busca: x.search, corpo: opcoes.body ? JSON.parse(opcoes.body) : null });
    if (metodo !== "GET") return new Response(null, { status: 204 });
    if (tabela === "clientes") {
      return Response.json([{ id: EMP, nome: "Ousadia Marketing", slug: "ousadia", plano: "escola",
        teto_conversas: 2000, ativo: true, ia_pausada: true, wa_phone_number_id: null, wa_token: null }]);
    }
    if (tabela === "canais") return Response.json([{ cliente_id: EMP }]);
    if (tabela === "atendentes") {
      return Response.json({ id: EU, cliente_id: EMP, nome: "Juliana", papel: "gestor", ativo: true,
        versao_sessao: 1, clientes: { ativo: true, modulos: {} } });
    }
    return Response.json([]);
  };
  return { saiu, falso, gravou: () => saiu.filter((s) => s.metodo !== "GET") };
}

async function pedir(d, { metodo = "GET", body, token }) {
  const req = { method: metodo, query: {}, headers: { authorization: `Bearer ${token}` }, body };
  const res = { status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  const original = globalThis.fetch;
  globalThis.fetch = d.falso;
  try { await painelClientes(req, res); } finally { globalThis.fetch = original; }
  return res;
}

const operador = () => gerarToken({ tipo: "operador" });

test("a lista traz o estado da IA e vê o número conectado em canais", async () => {
  const d = dublo();
  const r = await pedir(d, { token: operador() });
  assert.equal(r.code, 200);
  const [c] = r.body.clientes;
  assert.equal(c.ia_pausada, true);
  assert.equal(c.conectado, true, "canal ativo em `canais` conta como conectado");
  assert.equal("wa_token" in c, false, "o token nunca vai para a tela");
});

test("o operador desliga e liga a IA", async () => {
  for (const valor of [true, false]) {
    const d = dublo();
    const r = await pedir(d, { metodo: "PATCH", token: operador(), body: { id: EMP, ia_pausada: valor } });
    assert.equal(r.code, 200);
    const [g] = d.gravou();
    assert.equal(g.tabela, "clientes");
    assert.deepEqual(g.corpo, { ia_pausada: valor });
    assert.match(g.busca, new RegExp(`id=eq.${EMP}`));
  }
});

test("valor que não é verdadeiro ou falso é recusado sem gravar", async () => {
  for (const valor of ["sim", 1, null]) {
    const d = dublo();
    const r = await pedir(d, { metodo: "PATCH", token: operador(), body: { id: EMP, ia_pausada: valor } });
    assert.equal(r.code, 400);
    assert.equal(d.gravou().length, 0);
  }
});

test("gestor não liga nem desliga a IA", async () => {
  const d = dublo();
  const token = gerarToken({ tipo: "atendente", atendente: EU, cliente: EMP });
  const r = await pedir(d, { metodo: "PATCH", token, body: { id: EMP, ia_pausada: false } });
  assert.equal(r.code, 403);
  assert.equal(d.gravou().length, 0);
});

test("a tela de Clientes tem o botão e pede confirmação", async () => {
  const tela = await readFile(new URL("../src/Clientes.jsx", import.meta.url), "utf8");
  assert.match(tela, /Desligar IA/);
  assert.match(tela, /Ligar IA/);
  assert.match(tela, /confirm\(aviso\)/);
  assert.match(tela, /ia_pausada: pausar/);
});
