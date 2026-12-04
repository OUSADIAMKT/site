// O que o gestor (atendente com papel "gestor") pode abrir: Contatos, Turmas e
// o cadastro de Atendentes da própria empresa. Atendente comum continua de
// fora, e ninguém mexe na equipe de outra empresa.

import test from "node:test";
import assert from "node:assert/strict";

Object.assign(process.env, {
  SESSION_SECRET: "segredo-local-de-teste",
  SUPABASE_URL: "https://supabase.invalid",
  SUPABASE_SECRET_KEY: "chave-local-de-teste",
});

const { gerarToken } = await import("../api/_painel.js");
const { default: painelTurmas } = await import("../api/painel-turmas.js");
const { default: painelConversas } = await import("../api/painel-conversas.js");
const { default: painelAtendentes } = await import("../api/painel-atendentes.js");
import { readFile } from "node:fs/promises";

// O menu mora num .jsx (React), que o Node dos testes não carrega: lê-se o
// bloco de cada papel direto do código-fonte.
const lateral = await readFile(new URL("../src/Lateral.jsx", import.meta.url), "utf8");
function abasDoMenu(papel) {
  const de = lateral.indexOf("\n  " + papel + ": {");
  const ate = lateral.indexOf("\n  },", de);
  if (de < 0 || ate < 0) return [];
  return [...lateral.slice(de, ate).matchAll(/"([a-z-]+)"/g)].map((m) => m[1]);
}

const u = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const EMP = u(1);
const OUTRA = u(2);
const EU = u(77);
const COLEGA = u(78);
const DE_FORA = u(79);

// Dublê do PostgREST: devolve a linha certa para `atendentes?id=eq.X`, que é
// como a sessão (quem sou eu) e a conferência de dono (de quem é o alvo) perguntam.
function dublo(papelDeQuemPede) {
  const saiu = [];
  const equipe = {
    [EU]: { id: EU, cliente_id: EMP, nome: "Jackson", papel: papelDeQuemPede, ativo: true, versao_sessao: 1, clientes: { ativo: true, modulos: {} } },
    [COLEGA]: { id: COLEGA, cliente_id: EMP, nome: "Juliana", papel: "atendente", ativo: true, versao_sessao: 1, clientes: { ativo: true, modulos: {} } },
    [DE_FORA]: { id: DE_FORA, cliente_id: OUTRA, nome: "De outra empresa", papel: "atendente", ativo: true, versao_sessao: 1, clientes: { ativo: true, modulos: {} } },
  };
  const falso = async (url, opcoes = {}) => {
    const x = new URL(String(url));
    const metodo = opcoes.method || "GET";
    saiu.push({ caminho: x.pathname, metodo, corpo: opcoes.body });
    const tabela = x.pathname.replace("/rest/v1/", "");
    if (tabela !== "atendentes" || metodo !== "GET") return Response.json([]);
    const id = (x.searchParams.get("id") || "").replace("eq.", "");
    const aceita = String(opcoes.headers?.Accept || opcoes.headers?.accept || "");
    if (id) {
      const linha = equipe[id];
      if (aceita.includes("vnd.pgrst.object")) return linha ? Response.json(linha) : new Response(null, { status: 204 });
      return Response.json(linha ? [linha] : []);
    }
    const doCliente = (x.searchParams.get("cliente_id") || "").replace("eq.", "");
    return Response.json(Object.values(equipe).filter((a) => !doCliente || a.cliente_id === doCliente));
  };
  return { saiu, falso, gravou: () => saiu.filter((s) => s.metodo !== "GET") };
}

async function pedir(handler, d, { metodo = "GET", query = {}, body, token }) {
  const req = { method: metodo, query, headers: { authorization: `Bearer ${token}` }, body };
  const res = { status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  const original = globalThis.fetch;
  globalThis.fetch = d.falso;
  try { await handler(req, res); } finally { globalThis.fetch = original; }
  return res;
}

const comoEu = () => gerarToken({ tipo: "atendente", atendente: EU, cliente: EMP });

test("o menu do gestor tem Contatos, Turmas e Atendentes; o do atendente não", () => {
  const gestor = abasDoMenu("gestor");
  const comum = abasDoMenu("atendente");
  const operador = abasDoMenu("operador");
  assert.ok(gestor.length > 5 && comum.length > 3 && operador.length > 10, "leu os três menus");
  for (const aba of ["contatos", "turmas", "atendentes", "crm", "comercial", "crm-ajustes"]) {
    assert.ok(gestor.includes(aba), `gestor sem ${aba}`);
  }
  for (const aba of ["contatos", "turmas", "atendentes"]) {
    assert.ok(!comum.includes(aba), `atendente comum não deveria ver ${aba}`);
  }
  // As telas de implantação continuam só do operador.
  for (const aba of ["clientes", "canais", "disparos", "conexoes"]) {
    assert.ok(!gestor.includes(aba), `gestor não deveria ver ${aba}`);
    assert.ok(operador.includes(aba), `operador sem ${aba}`);
  }
});

test("gestor abre Contatos e Turmas da própria empresa; de outra, não", async () => {
  const d = dublo("gestor");
  const contatos = await pedir(painelConversas, d, { query: { rota: "contatos", cliente: EMP }, token: comoEu() });
  assert.equal(contatos.code, 200);
  const turmas = await pedir(painelTurmas, d, { query: { cliente: EMP }, token: comoEu() });
  assert.equal(turmas.code, 200);

  const outra = await pedir(painelConversas, d, { query: { rota: "contatos", cliente: OUTRA }, token: comoEu() });
  assert.equal(outra.code, 403, "gestor não vê contatos de outra empresa");
});

test("gestor continua sem importar nem disparar: é do operador", async () => {
  const d = dublo("gestor");
  for (const rota of ["importar", "disparos", "disparar"]) {
    const r = await pedir(painelConversas, d, { metodo: "POST", query: { rota, cliente: EMP }, body: {}, token: comoEu() });
    assert.equal(r.code, 403, `rota ${rota}`);
  }
});

test("atendente comum segue barrado em Contatos, Turmas e Atendentes", async () => {
  const d = dublo("atendente");
  const a = await pedir(painelConversas, d, { query: { rota: "contatos", cliente: EMP }, token: comoEu() });
  const b = await pedir(painelTurmas, d, { query: { cliente: EMP }, token: comoEu() });
  const c = await pedir(painelAtendentes, d, { query: { cliente: EMP }, token: comoEu() });
  assert.deepEqual([a.code, b.code, c.code], [403, 403, 403]);
});

test("gestor lista e cria atendente só na própria empresa", async () => {
  const d = dublo("gestor");
  const lista = await pedir(painelAtendentes, d, { query: { cliente: EMP }, token: comoEu() });
  assert.equal(lista.code, 200);
  assert.ok(lista.body.atendentes.every((a) => a.cliente_id === undefined || a.cliente_id === EMP));

  const fora = await pedir(painelAtendentes, d, { query: { cliente: OUTRA }, token: comoEu() });
  assert.equal(fora.code, 403, "listar equipe de outra empresa");

  const novo = await pedir(painelAtendentes, d, {
    metodo: "POST", query: {}, token: comoEu(),
    body: { cliente_id: EMP, nome: "Nova", email: "nova@exemplo.com.br", senha: "senha-forte-1" },
  });
  assert.equal(novo.code, 200);
  assert.equal(d.gravou().length, 1, "gravou a atendente");

  const criouFora = await pedir(painelAtendentes, d, {
    metodo: "POST", query: {}, token: comoEu(),
    body: { cliente_id: OUTRA, nome: "Intrusa", email: "x@exemplo.com.br", senha: "senha-forte-1" },
  });
  assert.equal(criouFora.code, 403, "criar em outra empresa");
  assert.equal(d.gravou().length, 1, "nada novo foi gravado");
});

test("gestor edita colega, mas não atendente de outra empresa nem a própria conta para pior", async () => {
  const d = dublo("gestor");
  const colega = await pedir(painelAtendentes, d, {
    metodo: "POST", query: {}, token: comoEu(), body: { id: COLEGA, papel: "gestor" },
  });
  assert.equal(colega.code, 200);

  const antes = d.gravou().length;
  const estranha = await pedir(painelAtendentes, d, {
    metodo: "POST", query: {}, token: comoEu(), body: { id: DE_FORA, ativo: false },
  });
  assert.equal(estranha.code, 403);

  const inexistente = await pedir(painelAtendentes, d, {
    metodo: "POST", query: {}, token: comoEu(), body: { id: u(99), ativo: false },
  });
  assert.equal(inexistente.code, 404);

  const seDesativa = await pedir(painelAtendentes, d, {
    metodo: "POST", query: {}, token: comoEu(), body: { id: EU, ativo: false },
  });
  assert.equal(seDesativa.code, 400);
  const seRebaixa = await pedir(painelAtendentes, d, {
    metodo: "POST", query: {}, token: comoEu(), body: { id: EU, papel: "atendente" },
  });
  assert.equal(seRebaixa.code, 400);
  assert.equal(d.gravou().length, antes, "nenhuma das recusadas gravou");

  // Trocar a própria senha continua permitido.
  const senha = await pedir(painelAtendentes, d, {
    metodo: "POST", query: {}, token: comoEu(), body: { id: EU, senha: "outra-senha-forte" },
  });
  assert.equal(senha.code, 200);
});

test("operador segue podendo tudo no cadastro de atendentes", async () => {
  const d = dublo("gestor");
  const op = gerarToken({ tipo: "operador" });
  const lista = await pedir(painelAtendentes, d, { query: { cliente: OUTRA }, token: op });
  assert.equal(lista.code, 200);
  const edita = await pedir(painelAtendentes, d, { metodo: "POST", query: {}, token: op, body: { id: DE_FORA, ativo: false } });
  assert.equal(edita.code, 200);
});
