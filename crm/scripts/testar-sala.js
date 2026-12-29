// Confere no ar o servidor das salas dos jogos: abre uma sala, entra nela e tenta
// comandar sem o segredo. Uso: node scripts/testar-sala.js [endereço]
import WebSocket from "ws";
import { randomBytes } from "node:crypto";

const URL_SALA = process.argv[2] || "wss://crm.ousadiamarketing.com.br/api/jogo-sala";
const letras = "ABCDEFGHJKMNPQRSTUVWXYZ";
const sala = "teste/" + Array.from(randomBytes(6), (b) => letras[b % letras.length]).join("");
const segredo = randomBytes(10).toString("hex");
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const abrir = (texto) => new Promise((ok, falha) => {
  const ws = new WebSocket(URL_SALA, { origin: "https://ousadiamarketing.com.br", handshakeTimeout: 10_000 });
  ws.veio = [];
  ws.on("message", (d) => ws.veio.push(String(d)));
  ws.on("open", async () => { ws.send(texto); await espera(1200); ok(ws); });
  ws.on("unexpected-response", (_, r) => falha(new Error("recusou com " + r.statusCode)));
  ws.on("error", falha);
  ws.on("close", (c) => ws.veio.push("fechou " + c));
});

try {
  const dono = await abrir(`S ${sala}/h\n${segredo}`);
  const convidado = await abrir(`S ${sala}/c/abc`);
  const intruso = await abrir(`S ${sala}/h\nsegredoerrado1`);
  convidado.send(`P ${sala}/h\n{"oi":1}`);
  dono.send(`P ${sala}/c/abc\n{"ola":1}`);
  await espera(1200);
  const certo = JSON.stringify(dono.veio) === JSON.stringify(["K", `${sala}/h\n{"oi":1}`])
    && JSON.stringify(convidado.veio) === JSON.stringify(["K", `${sala}/c/abc\n{"ola":1}`])
    && intruso.veio[0] === "X";
  console.log("dono", dono.veio, "convidado", convidado.veio, "intruso", intruso.veio);
  console.log(certo ? "sala dos jogos: ok" : "sala dos jogos: FALHOU");
  process.exit(certo ? 0 : 1);
} catch (e) {
  console.log("sala dos jogos: FALHOU,", e.message);
  process.exit(1);
}
