// Repassador das salas dos jogos do site (/jogos).
//
// Os celulares de uma sala não conseguem se ligar direto em muitas redes.
// Aqui cada um abre um WebSocket e o servidor só repassa as mensagens entre
// quem está na mesma sala. Nada é guardado, lido ou registrado: não toca no
// banco nem em nenhum dado do CRM.
//
// Protocolo (texto):
//   cliente -> "S <canal>"            assinar
//   cliente -> "P <canal>\n<dados>"   publicar
//   cliente -> "?"                    ainda está aí?
//   servidor -> "K"                   pronto (assinatura feita)
//   servidor -> "!"                   resposta ao "?"
//   servidor -> "N"                   ninguém escuta esse canal
//   servidor -> "<canal>\n<dados>"    mensagem de um canal assinado
// Canal: <jogo>/<SALA>/h (anfitrião), /t (todos) ou /c/<id> (um convidado).
//
// Mora no processo do CRM, então os tetos abaixo existem para o jogo nunca
// disputar memória ou processador com ele.

import { WebSocketServer } from "ws";

export const CAMINHO = "/api/jogo-sala";
const CANAL = /^[a-z0-9-]{1,24}\/[A-Z]{4}\/(h|t|c\/[a-z0-9]{1,16})$/;
const PADRAO = {
  conexoes: 160, // no total
  canais: 3, // por conexão
  bytes: 24 * 1024, // por mensagem
  porSegundo: 70, // mensagens por conexão
  fila: 256 * 1024, // cliente lento: acima disto, as mensagens dele são puladas
  origens: ["https://ousadiamarketing.com.br", "https://www.ousadiamarketing.com.br"],
};

/** Liga o repassador num servidor HTTP. `aceitaHost(host)` limita o endereço. */
export function ligarSalaJogo(servidor, aceitaHost = () => true, opcoes = {}) {
  const lim = { ...PADRAO, ...opcoes };
  const canais = new Map(); // canal -> Set de conexões
  const wss = new WebSocketServer({ noServer: true, maxPayload: lim.bytes, perMessageDeflate: false });

  const sair = (ws) => {
    for (const c of ws.meusCanais) {
      const s = canais.get(c);
      s?.delete(ws);
      if (s && !s.size) canais.delete(c);
    }
    ws.meusCanais.clear();
  };

  wss.on("connection", (ws) => {
    ws.meusCanais = new Set();
    ws.vivo = true;
    let credito = lim.porSegundo * 2, antes = Date.now();
    ws.on("pong", () => { ws.vivo = true; });
    ws.on("error", () => {});
    ws.on("close", () => sair(ws));
    ws.on("message", (dado, binario) => {
      if (binario) return ws.close(1003);
      const agora = Date.now();
      credito = Math.min(lim.porSegundo * 2, credito + ((agora - antes) / 1000) * lim.porSegundo);
      antes = agora;
      if (credito < 1) return; // rápido demais: ignora
      credito -= 1;
      const texto = dado.toString("utf8");
      if (texto === "?") return ws.send("!");
      if (texto.startsWith("S ")) {
        const canal = texto.slice(2);
        if (!CANAL.test(canal) || ws.meusCanais.size >= lim.canais) return ws.close(1008);
        ws.meusCanais.add(canal);
        if (!canais.has(canal)) canais.set(canal, new Set());
        canais.get(canal).add(ws);
        return ws.send("K");
      }
      const fim = texto.indexOf("\n");
      if (!texto.startsWith("P ") || fim < 0) return;
      const canal = texto.slice(2, fim);
      if (!CANAL.test(canal)) return;
      const alvo = canais.get(canal);
      if (!alvo) return ws.send("N");
      const saida = texto.slice(2);
      for (const o of alvo) if (o !== ws && o.readyState === 1 && o.bufferedAmount < lim.fila) o.send(saida);
    });
  });

  const recusar = (socket, codigo) => { socket.end(`HTTP/1.1 ${codigo}\r\nConnection: close\r\n\r\n`); };
  servidor.on("upgrade", (req, socket, cabeca) => {
    socket.on("error", () => {});
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
    if (String(req.url).split("?")[0] !== CAMINHO || !aceitaHost(host)) return recusar(socket, "404 Not Found");
    if (!lim.origens.includes(req.headers.origin)) return recusar(socket, "403 Forbidden");
    if (wss.clients.size >= lim.conexoes) return recusar(socket, "503 Service Unavailable");
    wss.handleUpgrade(req, socket, cabeca, (ws) => wss.emit("connection", ws, req));
  });

  // Celular que sumiu sem se despedir.
  const ronda = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.vivo) { ws.terminate(); continue; }
      ws.vivo = false;
      ws.ping();
    }
  }, 25_000);
  ronda.unref();

  return {
    canais,
    fechar() { clearInterval(ronda); for (const ws of wss.clients) ws.terminate(); wss.close(); },
  };
}
