// O rank dos jogos: a porta pública e o SQL de verdade, num Postgres (PGlite).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

process.env.ORIGENS_DO_SITE = "https://ousadiamarketing.com.br";
const { usarBanco } = await import("../api/_db.js");
const { default: rota, feio, limpar, tituloDaCidade, semanaDe } = await import("../api/jogo-rank.js");
let handler = rota;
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
    from: () => ({ delete: () => { const q = [], v = []; const f = (op) => (c, x) => { v.push(x); q.push(`${c} ${op} $${v.length}`); return o; }; const o = { eq: f("="), neq: f("<>"), like: f("like"), then: (a, b) => pg.query(`delete from jogo_rank where ${q.join(" and ")}`, v).then(() => ({}), (error) => ({ error })).then(a, b) }; return o; } }),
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

test("semana zera na segunda de Belém, cidades somam os 5 melhores e apagar tira de tudo", async () => {
  assert.equal(semanaDe(Date.parse("2026-12-28T02:59:00Z")), "2026w52", "domingo 23h59 em Belém");
  assert.equal(semanaDe(Date.parse("2026-12-28T03:00:00Z")), "2026w53", "segunda 0h em Belém");
  assert.equal(semanaDe(Date.parse("2027-01-04T12:00:00Z")), "2027w01");
  // processo novo: a limpeza roda uma vez por semana em cada um
  handler = (await import("../api/jogo-rank.js?novo")).default;
  const pg = await banco();
  try {
    await pg.query("insert into jogo_rank(jogo,chave,nome,cidade,pontos) values ('sos-banzeiro-2020w01',$1,'Velha','Altamira',99)", [K(9)]);
    for (let i = 1; i <= 6; i++) await chamar("POST", jogada(i, "Ana", i * 10));
    let r = await chamar("POST", jogada(7, "Beto", 150, "santarém"));
    assert.equal(r.corpo.semana.total, 7);
    assert.equal(r.corpo.semana.eu.pos, 1);
    assert.deepEqual(r.corpo.cidades.map((c) => [c.cidade, c.pontos, c.gente]), [["Altamira", 200, 6], ["Santarém", 150, 1]]);
    const velhas = await pg.query("select count(*)::int n from jogo_rank where jogo = 'sos-banzeiro-2020w01'");
    assert.equal(velhas.rows[0].n, 0, "semana passada não fica guardada");
    await chamar("POST", { jogo: "sos-banzeiro", chave: K(7), apagar: true });
    r = await chamar("GET", { jogo: "sos-banzeiro" });
    assert.equal(r.corpo.total, 6);
    assert.equal(r.corpo.semana.total, 6);
    await pg.exec("reset role; drop function jogo_rank_cidades(text); set role service_role");
    r = await chamar("GET", { jogo: "sos-banzeiro" });
    assert.equal(r.codigo, 200, "sem a função de cidades o rank continua");
    assert.equal(r.corpo.cidades, null);
  } finally { usarBanco(null); await pg.close(); }
});

test("Pixel Fighter tem rank próprio, separado do Banzeiro, com teto por tempo", async () => {
  const pg = await banco();
  try {
    const luta = (n, nome, pontos, tempo) => ({ jogo: "pixel-fighter", chave: K(n), nome, cidade: "altamira", pontos, tempo });
    await chamar("POST", jogada(1, "Ana", 40));
    let r = await chamar("POST", luta(1, "Ana", 1500, 240));
    assert.equal(r.codigo, 200);
    assert.equal(r.corpo.total, 1);
    assert.equal(r.corpo.semana.eu.pontos, 1500);
    assert.equal(r.corpo.cidades[0].pontos, 1500);
    assert.equal((await chamar("POST", luta(2, "Beto", 3000, 20))).codigo, 400, "pontos demais para o tempo");
    await chamar("POST", { jogo: "pixel-fighter", chave: K(1), apagar: true });
    r = await chamar("GET", { jogo: "sos-banzeiro" });
    assert.equal(r.corpo.total, 1, "sair de um rank não tira do outro");
  } finally { usarBanco(null); await pg.close(); }
});

test("Arena: Jornada rápida demais ou com pontos demais para o tempo não entra", async () => {
  const pg = await banco();
  try {
    const j = (n, pontos, tempo) => ({ jogo: "arena-j2", chave: K(n), nome: "Ana", cidade: "altamira", pontos, tempo });
    assert.equal((await chamar("POST", j(1, 3000, 10), undefined, "2.2.2.2")).codigo, 400, "menos de 1 minuto de luta");
    assert.equal((await chamar("POST", j(1, 3500, 2400), undefined, "2.2.2.2")).codigo, 400, "rapidez já não vale aos 40 minutos");
    assert.equal((await chamar("POST", j(1, 5000, 300), undefined, "2.2.2.2")).codigo, 200);
    assert.equal((await chamar("POST", j(2, 2900, 2400), undefined, "2.2.2.2")).codigo, 200);
  } finally { usarBanco(null); await pg.close(); }
});

test("palavrão esticado ou no diminutivo não passa; nomes parecidos passam", async () => {
  for (const n of ["Puuuta", "Merdinha", "Putão", "Pooorra", "Fodinha", "Viadinho", "Cuzinho"]) assert.ok(feio(n), n);
  for (const n of ["Rolinha", "Painho", "Paulinho", "Porã", "Lucca", "Cornélio", "Macacos da Mata"]) assert.ok(!feio(n), n);
  assert.ok(!feio("Ponta Porã", true));
});

test("placar em rajada do mesmo IP é freado", async () => {
  const pg = await banco();
  try {
    let ultimo;
    for (let i = 0; i < 61; i++) ultimo = await chamar("POST", jogada(i % 9 + 1, "Ana", 10 + i), undefined, "3.3.3.3");
    assert.equal(ultimo.codigo, 429);
    assert.equal((await chamar("GET", { jogo: "sos-banzeiro" }, undefined, "3.3.3.3")).codigo, 200, "olhar a lista continua");
  } finally { usarBanco(null); await pg.close(); }
});
