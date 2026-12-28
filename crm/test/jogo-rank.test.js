// O rank dos jogos: a porta pública e o SQL de verdade, num Postgres (PGlite).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

process.env.ORIGENS_DO_SITE = "https://ousadiamarketing.com.br";
const { usarBanco } = await import("../api/_db.js");
const { default: handler, feio, limpar, tituloDaCidade } = await import("../api/jogo-rank.js");
const sql = readFileSync(new URL("../banco/06-jogo-rank.sql", import.meta.url), "utf8");

async function banco() {
  const pg = new PGlite();
  await pg.exec("create schema if not exists extensions; create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to service_role;");
  await pg.exec(sql);
  await pg.exec(sql); // pode rodar de novo
  await pg.exec("set role service_role");
  usarBanco({
    rpc: async (f, a) => {
      const n = Object.keys(a);
      try {
        const r = await pg.query(`select ${f}(${n.map((k, i) => `${k} => $${i + 1}`).join(", ")}) as d`, Object.values(a));
        return { data: r.rows[0].d };
      } catch (error) { return { error }; }
    },
    from: () => ({ delete: () => ({ eq: (_a, j) => ({ eq: async (_b, c) => { await pg.query("delete from jogo_rank where jogo=$1 and chave=$2", [j, c]); return {}; } }) }) }),
  });
  return pg;
}

async function chamar(method, dado, origin = "https://ousadiamarketing.com.br", ip = "1.1.1.1") {
  const res = { cab: {}, setHeader(k, v) { this.cab[k] = v; }, status(c) { this.codigo = c; return this; }, json(d) { this.corpo = d; return this; }, end() { return this; } };
  await handler({ method, headers: { origin, "x-forwarded-for": ip }, query: method === "GET" ? dado : {}, body: method === "POST" ? JSON.stringify(dado) : undefined }, res);
  return res;
}
const K = (n) => String(n).repeat(16);
const jogada = (n, nome, pontos, cidade = "altamira") => ({ jogo: "sos-banzeiro", chave: K(n), nome, cidade, pontos, tempo: 60 });

test("ordena por pontos, guarda só o melhor e nunca devolve a chave", async () => {
  const pg = await banco();
  try {
    await chamar("POST", jogada(1, "Ana", 40));
    await chamar("POST", jogada(2, "Beto", 90, "vitória DO xingu"));
    let r = await chamar("POST", jogada(1, "Ana", 20));
    assert.equal(r.corpo.eu.pontos, 40, "pontuação pior não troca");
    r = await chamar("POST", jogada(1, "Ana", 120));
    assert.deepEqual(r.corpo.lista.map((x) => [x.pos, x.nome, x.cidade, x.pontos, x.eu]),
      [[1, "Ana", "Altamira", 120, true], [2, "Beto", "Vitória do Xingu", 90, false]]);
    r = await chamar("GET", { jogo: "sos-banzeiro" });
    assert.equal(r.codigo, 200);
    assert.equal(r.corpo.total, 2);
    assert.equal(r.corpo.eu, null);
    assert.ok(!JSON.stringify(r.corpo).includes(K(1)));
    await chamar("POST", { jogo: "sos-banzeiro", chave: K(1), apagar: true });
    r = await chamar("GET", { jogo: "sos-banzeiro" });
    assert.deepEqual(r.corpo.lista.map((x) => x.nome), ["Beto"]);
    await pg.exec("reset role; set role anon");
    await assert.rejects(pg.query("select * from jogo_rank"), /permission denied/);
  } finally { usarBanco(null); await pg.close(); }
});

test("barra origem estranha, placar impossível, telefone e palavrão", async () => {
  const pg = await banco();
  try {
    assert.equal((await chamar("POST", jogada(1, "Ana", 40), "https://outro.com")).codigo, 403);
    assert.equal((await chamar("POST", jogada(1, "Ana", 900))).codigo, 400);
    assert.equal((await chamar("POST", jogada(1, "Ana", 4.5))).codigo, 400);
    assert.equal((await chamar("POST", jogada(1, "Ana 93991", 40))).corpo.campo, "nome");
    assert.equal((await chamar("POST", jogada(1, "Pu.ta", 40))).corpo.campo, "nome");
    assert.equal((await chamar("POST", jogada(1, "Ana", 40, "@insta"))).corpo.campo, "cidade");
    assert.equal((await chamar("POST", { ...jogada(1, "Ana", 40), chave: "x" })).codigo, 400);
    assert.equal((await chamar("GET", { jogo: "constructor" })).codigo, 400);
    assert.equal((await chamar("GET", { jogo: "sos-banzeiro" })).corpo.total, 0);
  } finally { usarBanco(null); await pg.close(); }
});

test("nomes comuns passam; sem a tabela responde 503", async () => {
  for (const n of ["Paula", "Ana Pinto", "Rolando", "Cunha", "Marcus", "João D'Ávila", "Tháscila", "Macacos da Mata"]) assert.ok(limpar(n, 16) && !feio(n), n);
  for (const n of ["Itaituba", "Pau d'Arco"]) assert.ok(limpar(n, 40) && !feio(n, true), n);
  assert.equal(tituloDaCidade("SÃO félix Do xingu"), "São Félix do Xingu");
  usarBanco({ rpc: async () => ({ error: { message: "relation does not exist" } }) });
  assert.equal((await chamar("GET", { jogo: "sos-banzeiro" })).codigo, 503);
  usarBanco(null);
});
