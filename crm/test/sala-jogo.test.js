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
