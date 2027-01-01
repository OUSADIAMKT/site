// A tela do rank dos jogos no painel: só o operador entra, e tirar alguém vale
// só para aquele jogo (geral e semana).
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

process.env.SESSION_SECRET = "segredo-local-de-teste";
const { usarBanco } = await import("../api/_db.js");
const { gerarToken } = await import("../api/_painel.js");
const { default: rota } = await import("../api/painel-jogos.js");
const sql = readFileSync(new URL("../banco/06-jogo-rank.sql", import.meta.url), "utf8");

const chamar = async (method, body, token) => {
  const res = { cab: {}, setHeader(k, v) { this.cab[k] = v; }, status(c) { this.codigo = c; return this; }, json(d) { this.corpo = d; return this; } };
  await rota({ method, query: {}, headers: token ? { authorization: `Bearer ${token}` } : {}, body }, res);
  return res;
};

test("sem sessão de operador não entra", async () => {
  assert.equal((await chamar("GET")).codigo, 401);
  const atendente = gerarToken({ tipo: "atendente", id: "x", cliente_id: "y", versao_sessao: 1 });
  const r = await chamar("GET", undefined, atendente);
  assert.ok([401, 403, 500].includes(r.codigo), `atendente barrado (${r.codigo})`);
});

test("operador vê a lista geral e tira alguém de um jogo só", async () => {
  const pg = new PGlite();
  await pg.exec("create schema if not exists extensions; create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to service_role;");
  await pg.exec(sql);
  const A = "a".repeat(16), B = "b".repeat(16);
  await pg.exec(`insert into jogo_rank(jogo,chave,nome,cidade,pontos) values
    ('sos-banzeiro','${A}','Ana','Altamira',50), ('sos-banzeiro-2027w01','${A}','Ana','Altamira',50),
    ('arena-j2','${A}','Ana','Altamira',4000), ('sos-banzeiro','${B}','Beto','Belém',40)`);
  usarBanco({
    from: () => {
      const q = [], v = [];
      const f = (op) => (c, x) => { v.push(x); q.push(`${c} ${op} $${v.length}`); return o; };
      const o = {
        select() { return o; }, order() { return o; }, limit() { return o; },
        delete() { o.tirar = true; return o; }, eq: f("="), like: f("like"),
        then(a, b) {
          const p = o.tirar ? pg.query(`delete from jogo_rank where ${q.join(" and ")}`, v).then(() => ({}))
            : pg.query("select jogo, chave, nome, cidade, pontos, atingido_em from jogo_rank order by atingido_em desc").then((r) => ({ data: r.rows }));
          return p.then(a, b);
        },
      };
      return o;
    },
  });
  try {
    const op = gerarToken({ tipo: "operador", nome: "Operador" });
    let r = await chamar("GET", undefined, op);
    assert.equal(r.codigo, 200);
    assert.equal(r.corpo.linhas.length, 3, "a semana não aparece repetida");
    assert.equal((await chamar("POST", { jogo: "constructor", chave: A }, op)).codigo, 400);
    assert.equal((await chamar("POST", { jogo: "sos-banzeiro", chave: "x" }, op)).codigo, 400);
    r = await chamar("POST", { jogo: "sos-banzeiro", chave: A }, op);
    assert.equal(r.codigo, 200);
    const sobra = (await pg.query("select jogo, nome from jogo_rank order by jogo, nome")).rows.map((l) => `${l.jogo}:${l.nome}`);
    assert.deepEqual(sobra, ["arena-j2:Ana", "sos-banzeiro:Beto"]);
  } finally { usarBanco(null); await pg.close(); }
});
