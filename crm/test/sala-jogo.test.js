import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import WebSocket from "ws";
import { ligarSalaJogo, CAMINHO } from "../sala-jogo.js";

const ORIGEM = "https://ousadiamarketing.com.br";

async function subir(opcoes) {
  const srv = http.createServer((_, res) => res.end("crm"));
  const sala = ligarSalaJogo(srv, (h) => h === "127.0.0.1", opcoes);
  srv.listen(0, "127.0.0.1");
  await once(srv, "listening");
  const base = `127.0.0.1:${srv.address().port}`;
  return { base, sala, parar: () => { sala.fechar(); srv.close(); } };
}
async function entrar(base, canais, origin = ORIGEM) {
  const ws = new WebSocket(`ws://${base}${CAMINHO}`, { origin });
  ws.recebidas = [];
  ws.on("message", (d) => ws.recebidas.push(d.toString()));
  await once(ws, "open");
  for (const c of canais) ws.send("S " + c);
  while (ws.recebidas.length < canais.length) await new Promise((r) => setTimeout(r, 5));
  ws.recebidas.length = 0;
  return ws;
}
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

test("repassa só para quem está no canal, e não devolve a quem mandou", async () => {
  const s = await subir();
  const dono = await entrar(s.base, ["kalhambeque/ABCD/h"]);
  const a = await entrar(s.base, ["kalhambeque/ABCD/c/aa", "kalhambeque/ABCD/t"]);
  const b = await entrar(s.base, ["kalhambeque/ABCD/c/bb", "kalhambeque/ABCD/t"]);
  const outra = await entrar(s.base, ["kalhambeque/WXYZ/t"]);
  a.send('P kalhambeque/ABCD/h\n{"oi":1}');
  dono.send('P kalhambeque/ABCD/c/bb\n{"x":"ação\\n"}');
  dono.send("P kalhambeque/ABCD/t\n2");
  await espera(80);
  assert.deepEqual(dono.recebidas, ['kalhambeque/ABCD/h\n{"oi":1}']);
  assert.deepEqual(a.recebidas, ["kalhambeque/ABCD/t\n2"]);
  assert.deepEqual(b.recebidas, ['kalhambeque/ABCD/c/bb\n{"x":"ação\\n"}', "kalhambeque/ABCD/t\n2"]);
  assert.deepEqual(outra.recebidas, []);
  outra.send("?");
  outra.send("P kalhambeque/WXYZ/h\n1");
  await espera(50);
  assert.deepEqual(outra.recebidas, ["!", "N"], "sinal de vida e aviso de sala sem anfitrião");
  s.parar();
});

test("recusa outra origem, outro caminho e excesso de conexões", async () => {
  const s = await subir({ conexoes: 1 });
  const recusa = async (caminho, origin) => {
    const ws = new WebSocket(`ws://${s.base}${caminho}`, { origin });
    const [, res] = await once(ws, "unexpected-response");
    ws.on("error", () => {});
    return res.statusCode;
  };
  assert.equal(await recusa(CAMINHO, "https://outro.com"), 403);
  assert.equal(await recusa("/api/painel-entrar", ORIGEM), 404);
  await entrar(s.base, ["kalhambeque/ABCD/h"]);
  assert.equal(await recusa(CAMINHO, ORIGEM), 503);
  assert.equal(await (await fetch(`http://${s.base}/`)).text(), "crm");
  s.parar();
});

test("canal inválido, mensagem gigante e rajada não derrubam nada", async () => {
  const s = await subir({ porSegundo: 10 });
  const ruim = await entrar(s.base, []);
  ruim.send("S ../../etc");
  await once(ruim, "close");
  const grande = await entrar(s.base, ["kalhambeque/ABCD/t"]);
  grande.on("error", () => {});
  grande.send("P kalhambeque/ABCD/t\n" + "x".repeat(40_000));
  await once(grande, "close");
  const ouve = await entrar(s.base, ["kalhambeque/ABCD/t"]);
  const fala = await entrar(s.base, ["kalhambeque/ABCD/h"]);
  for (let i = 0; i < 200; i++) fala.send("P kalhambeque/ABCD/t\n" + i);
  await espera(80);
  assert.ok(ouve.recebidas.length >= 15 && ouve.recebidas.length <= 25, String(ouve.recebidas.length));
  fala.close(); ouve.close();
  await espera(50);
  assert.equal(s.sala.canais.size, 0);
  s.parar();
});

const SEG = "segredo12345", SEG2 = "outro1234567";
const pede = async (base, texto) => {
  const ws = new WebSocket(`ws://${base}${CAMINHO}`, { origin: ORIGEM });
  ws.recebidas = [];
  ws.on("message", (d) => ws.recebidas.push(d.toString()));
  await once(ws, "open");
  ws.send(texto);
  await espera(40);
  return ws;
};

test("só quem sabe o segredo comanda a sala", async () => {
  const s = await subir({ guarda: 120 });
  const dono = await pede(s.base, `S faturar/ABCDEF/h\n${SEG}`);
  assert.deepEqual(dono.recebidas, ["K"]);
  const conv = await pede(s.base, "S faturar/ABCDEF/c/aa");
  const intruso = await pede(s.base, `S faturar/ABCDEF/h\n${SEG2}`);
  assert.deepEqual(intruso.recebidas, ["X"]);
  assert.deepEqual((await pede(s.base, "S faturar/ABCDEF/h")).recebidas, ["X"], "sem segredo também não");
  // Convidado não fala no lugar de quem comanda.
  const outro = await pede(s.base, "S faturar/ABCDEF/c/bb");
  outro.send('P faturar/ABCDEF/c/aa\n{"mal":1}');
  outro.send('P faturar/ABCDEF/t\n{"mal":1}');
  dono.send('P faturar/ABCDEF/c/aa\n{"bem":1}');
  await espera(50);
  assert.deepEqual(conv.recebidas, ["K", 'faturar/ABCDEF/c/aa\n{"bem":1}']);
  // Quem estava na sala assume com o mesmo segredo, inclusive logo depois de ela esvaziar.
  dono.close();
  await espera(40);
  assert.deepEqual((await pede(s.base, `S faturar/ABCDEF/h\n${SEG2}`)).recebidas, ["X"], "vaga guardada");
  const novo = await pede(s.base, `S faturar/ABCDEF/h\n${SEG}`);
  assert.deepEqual(novo.recebidas, ["K"]);
  novo.close();
  await espera(200);
  assert.deepEqual((await pede(s.base, `S faturar/ABCDEF/h\n${SEG2}`)).recebidas, ["K"], "depois do prazo, o código fica livre");
  assert.deepEqual((await pede(s.base, "S faturar/QWERTY/h")).recebidas, ["X"], "sala nova exige segredo");
  s.parar();
});

test("uma conexão, uma sala; e teto por internet", async () => {
  const s = await subir({ porIp: 3, novasPorMinuto: 6 });
  const a = await pede(s.base, "S egua/ABCDEF/t");
  a.send("S egua/GHJKLM/t");
  await once(a, "close");
  const dono = await pede(s.base, `S egua/ABCDEF/h\n${SEG}`);
  const b = await pede(s.base, "S egua/GHJKLM/t");
  b.send("P egua/ABCDEF/h\n1");
  await espera(40);
  assert.deepEqual(dono.recebidas, ["K"], "não fala com sala em que não está");
  await pede(s.base, "S egua/ABCDEF/t");
  const cheio = async () => { const ws = new WebSocket(`ws://${s.base}${CAMINHO}`, { origin: ORIGEM }); ws.on("error", () => {}); return (await once(ws, "unexpected-response"))[1].statusCode; };
  assert.equal(await cheio(), 429, "conexões ao mesmo tempo");
  dono.close(); b.close();
  await espera(40);
  await pede(s.base, "S egua/ABCDEF/t");
  assert.equal(await cheio(), 429, "tentativas por minuto");
  s.parar();
});
