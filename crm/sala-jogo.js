// Repassador das salas dos jogos do site (/jogos).
//
// Os celulares de uma sala não conseguem se ligar direto em muitas redes.
// Aqui cada um abre um WebSocket e o servidor só repassa as mensagens entre
// quem está na mesma sala. Nada é guardado, lido ou registrado: não toca no
// banco nem em nenhum dado do CRM.
//
// Protocolo (texto):
//   cliente -> "S <canal>"            assinar
//   cliente -> "S <SALA>/h\n<segredo>" assinar como quem comanda a sala
//   cliente -> "P <canal>\n<dados>"   publicar
//   cliente -> "?"                    ainda está aí?
//   servidor -> "K"                   pronto (assinatura feita)
//   servidor -> "!"                   resposta ao "?"
//   servidor -> "N"                   ninguém escuta esse canal
//   servidor -> "X"                   esta sala já é comandada com outro segredo
//   servidor -> "<canal>\n<dados>"    mensagem de um canal assinado
// Canal: <jogo>/<SALA>/h (anfitrião), /t (todos) ou /c/<id> (um convidado).
//
// Regras contra abuso:
// - Só quem assina o canal /h fala com os convidados (/t e /c). O primeiro a abrir
//   a sala escolhe o segredo; depois, só entra no /h quem souber. O jogo passa o
//   segredo apenas para quem está na lista da sala, que pode assumir o comando.
// - Cada conexão vale para uma sala só, e cada internet tem teto de conexões e de
//   tentativas: não dá para sair testando códigos nem ocupar todas as vagas.
//
// Mora no processo do CRM, então os tetos abaixo existem para o jogo nunca
// disputar memória ou processador com ele.

import { WebSocketServer } from "ws";

export const CAMINHO = "/api/jogo-sala";
// Código de 6 letras. O de 4 é das versões antigas dos jogos, ainda abertas em
// algum celular: pode sair daqui depois de janeiro de 2027.
const CANAL = /^([a-z0-9-]{1,24}\/(?:[A-Z]{6}|[A-Z]{4}))\/(h|t|c\/[a-z0-9]{1,16})$/;
const SEGREDO = /^[a-z0-9]{12,40}$/;
const PADRAO = {
  conexoes: 300, // no total
  porIp: 80, // ao mesmo tempo, na mesma internet (uma escola inteira sai pelo mesmo IP)
  novasPorMinuto: 600, // na mesma internet
  guarda: 3 * 60_000, // a sala vazia continua reservada para quem sabe o segredo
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
  const salas = new Map(); // sala -> { segredo, ate } (ate = 0 enquanto há quem comande)
  const ips = new Map(); // ip -> { abertas, novas, desde }
  const wss = new WebSocketServer({ noServer: true, maxPayload: lim.bytes, perMessageDeflate: false });

  const sair = (ws) => {
    for (const c of ws.meusCanais) {
      const s = canais.get(c);
      s?.delete(ws);
      if (s && !s.size) {
        canais.delete(c);
        const sala = c.endsWith("/h") && salas.get(c.slice(0, -2));
        if (sala) sala.ate = Date.now() + lim.guarda;
      }
    }
    ws.meusCanais.clear();
  };

  /** Pode comandar? O primeiro segredo vale até a sala ficar vazia por um tempo. */
  const podeComandar = (sala, segredo) => {
    const d = salas.get(sala), agora = Date.now();
    if (d && (!d.ate || d.ate > agora)) {
      if (d.segredo !== segredo) return false;
      d.ate = 0;
      return true;
    }
    if (segredo === null) return /\/[A-Z]{4}$/.test(sala); // jogo antigo, sem segredo
    salas.set(sala, { segredo, ate: 0 });
    return true;
  };

  wss.on("connection", (ws, req, ip) => {
    const meuIp = ips.get(ip);
    if (meuIp) meuIp.abertas++;
    ws.meusCanais = new Set();
    ws.sala = null;
    ws.vivo = true;
    let credito = lim.porSegundo * 2, antes = Date.now();
    ws.on("pong", () => { ws.vivo = true; });
    ws.on("error", () => {});
    ws.on("close", () => { sair(ws); if (meuIp) meuIp.abertas--; });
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
        const [canal, segredo = null] = texto.slice(2).split("\n");
        const m = CANAL.exec(canal);
        if (!m || ws.meusCanais.size >= lim.canais || (ws.sala && ws.sala !== m[1])) return ws.close(1008);
        if (m[2] === "h") {
          if (segredo !== null && !SEGREDO.test(segredo)) return ws.close(1008);
          if (!podeComandar(m[1], segredo)) return ws.send("X");
        }
        ws.sala = m[1];
        ws.meusCanais.add(canal);
        if (!canais.has(canal)) canais.set(canal, new Set());
        canais.get(canal).add(ws);
        return ws.send("K");
      }
      const fim = texto.indexOf("\n");
      if (!texto.startsWith("P ") || fim < 0) return;
      const canal = texto.slice(2, fim);
      const m = CANAL.exec(canal);
      if (!m || m[1] !== ws.sala) return;
      if (m[2] !== "h" && !ws.meusCanais.has(`${ws.sala}/h`)) return; // só quem comanda fala com os convidados
      const alvo = canais.get(canal);
      if (!alvo) return ws.send("N");
      const saida = texto.slice(2);
      for (const o of alvo) if (o !== ws && o.readyState === 1 && o.bufferedAmount < lim.fila) o.send(saida);
    });
  });

  // O Caddy escreve o IP de verdade no fim da lista. No IPv6, vale a rede (/64).
  const ipDe = (req) => {
    const v = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "?").split(",").pop().trim();
    return v.includes(":") && !v.includes(".") ? v.split(":").slice(0, 4).join(":") : v;
  };
  const recusar = (socket, codigo) => { socket.end(`HTTP/1.1 ${codigo}\r\nConnection: close\r\n\r\n`); };
  servidor.on("upgrade", (req, socket, cabeca) => {
    socket.on("error", () => {});
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
    if (String(req.url).split("?")[0] !== CAMINHO || !aceitaHost(host)) return recusar(socket, "404 Not Found");
    if (!lim.origens.includes(req.headers.origin)) return recusar(socket, "403 Forbidden");
    if (wss.clients.size >= lim.conexoes) return recusar(socket, "503 Service Unavailable");
    const ip = ipDe(req), agora = Date.now();
    let q = ips.get(ip);
    if (!q) ips.set(ip, (q = { abertas: 0, novas: 0, desde: agora }));
    if (agora - q.desde > 60_000) { q.desde = agora; q.novas = 0; }
    if (++q.novas > lim.novasPorMinuto || q.abertas >= lim.porIp) return recusar(socket, "429 Too Many Requests");
    wss.handleUpgrade(req, socket, cabeca, (ws) => wss.emit("connection", ws, req, ip));
  });

  // Celular que sumiu sem se despedir.
  const ronda = setInterval(() => {
    const agora = Date.now();
    for (const [k, d] of salas) if (d.ate && d.ate < agora) salas.delete(k);
    for (const [k, q] of ips) if (!q.abertas && agora - q.desde > 60_000) ips.delete(k);
    for (const ws of wss.clients) {
      if (!ws.vivo) { ws.terminate(); continue; }
      ws.vivo = false;
      ws.ping();
    }
  }, 25_000);
  ronda.unref();

  return {
    canais,
    salas,
    fechar() { clearInterval(ronda); for (const ws of wss.clients) ws.terminate(); wss.close(); },
  };
}
