// /api/jogo-rank: o rank dos jogos do site.
//
//   GET  ?jogo=sos-banzeiro          a lista
//   POST {jogo, chave}               a lista com a minha posição
//   POST {jogo, chave, nome, cidade, pontos, tempo}   entra ou melhora
//   POST {jogo, chave, apagar: true} sai da lista
//
// Porta pública, como /api/lead: confere origem, freia por IP e valida tudo.
// O freio é folgado porque uma escola inteira sai pelo mesmo IP.
// O placar vem do celular, então dá para trapacear. O teto por segundo de jogo
// só barra o absurdo; não usar para prêmio.
//
// Enquanto banco/06-jogo-rank.sql não for aplicado, responde 503 e o jogo
// mostra o rank do próprio celular.

import { db } from "./_db.js";
import { origemDaRequisicao } from "./lead.js";

// Por jogo: quantos pontos cabem, no máximo, em `s` segundos.
const JOGOS = { "sos-banzeiro": (s) => 15 + s * 3.5 };
const LIMITE = 240;
const JANELA = 1000 * 60 * 10;
const tentativas = new Map();

const PROIBIDAS = ["caralho", "porra", "buceta", "boceta", "xoxota", "piroca", "pirocudo", "rola", "pau", "penis", "cu", "cuzao", "cuzinho", "puta", "putinha", "puto", "viado", "viadinho", "bicha", "sapatao", "traveco", "arrombado", "foder", "foda", "fodase", "fdp", "merda", "bosta", "vagabunda", "vadia", "piranha", "macaco", "nazista", "hitler", "estupro", "estuprador", "pedofilo", "corno", "otario", "retardado", "mongol", "punheta", "gozada", "sexo", "xvideos", "pornhub"];
const CURTAS = new Set(["cu", "pau", "rola", "puto", "foda", "bicha", "macaco", "corno", "sexo", "mongol", "piranha", "bosta", "porra", "merda", "puta", "penis", "vadia"]);

const simples = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// "Pau d'Arco" é cidade.
const DE_CIDADE = new Set(["pau", "rola", "macaco", "piranha"]);

export function feio(texto, cidade = false) {
  const t = simples(texto);
  const palavras = t.split(/[^a-z]+/).filter(Boolean);
  const junto = t.replace(/[^a-z]/g, "");
  return PROIBIDAS.some((p) => !(cidade && DE_CIDADE.has(p)) && (palavras.includes(p) || junto === p || (!CURTAS.has(p) && p.length > 4 && junto.includes(p))));
}

/** Só letras, espaço, hífen, ponto e apóstrofo: não cabe telefone, @ nem link. */
export function limpar(valor, max) {
  if (typeof valor !== "string") return null;
  const t = valor.normalize("NFC").replace(/\s+/g, " ").trim();
  if (t.length < 2 || t.length > max || !/^\p{L}[\p{L}\p{M} .'’-]*$/u.test(t)) return null;
  return t;
}

const MIUDAS = new Set(["de", "do", "da", "dos", "das", "e"]);
/** "são félix DO xingu" e "São Félix do Xingu" viram a mesma cidade. */
export const tituloDaCidade = (c) => c.toLocaleLowerCase("pt-BR").split(" ")
  .map((p, i) => (i && MIUDAS.has(p) ? p : p.replace(/^\p{L}|(?<=[-'’])\p{L}/gu, (l) => l.toLocaleUpperCase("pt-BR")))).join(" ");

function excedeu(ip) {
  const agora = Date.now();
  const r = tentativas.get(ip);
  if (!r || agora - r.desde > JANELA) {
    tentativas.set(ip, { contagem: 1, desde: agora });
    if (tentativas.size > 5000) for (const [k, v] of tentativas) if (agora - v.desde > JANELA) tentativas.delete(k);
    return false;
  }
  r.contagem += 1;
  return r.contagem > LIMITE;
}

const origensPermitidas = () => String(process.env.ORIGENS_DO_SITE || "https://ousadiamarketing.com.br,https://www.ousadiamarketing.com.br")
  .split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean);

export default async function handler(req, res) {
  const origem = origemDaRequisicao(req);
  const permitida = origem && origensPermitidas().includes(origem);
  if (permitida) {
    res.setHeader("Access-Control-Allow-Origin", origem);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") {
    if (!permitida) return res.status(403).end();
    res.setHeader("Access-Control-Allow-Methods", "GET, POST");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
    return res.status(204).end();
  }
  if (!["GET", "POST"].includes(req.method)) return res.status(405).json({ error: "Método não permitido" });
  if (!permitida) return res.status(403).json({ error: "Origem não permitida." });

  const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket?.remoteAddress || "?";
  if (excedeu(ip)) return res.status(429).json({ error: "Muita gente ao mesmo tempo. Tenta daqui a pouco." });

  let c = req.method === "GET" ? req.query : req.body;
  if (Buffer.isBuffer(c)) c = c.toString("utf8");
  if (typeof c === "string") {
    if (c.length > 2000) return res.status(413).json({ error: "Corpo grande demais." });
    try { c = JSON.parse(c); } catch { return res.status(400).json({ error: "Corpo inválido." }); }
  }
  if (!c || typeof c !== "object" || !Object.hasOwn(JOGOS, c.jogo)) return res.status(400).json({ error: "Jogo desconhecido." });
  const chave = typeof c.chave === "string" && /^[a-z0-9]{16,40}$/.test(c.chave) ? c.chave : null;
  if (req.method === "POST" && !chave) return res.status(400).json({ error: "Falta a chave do jogador." });

  try {
    let r;
    if (req.method === "POST" && c.apagar === true) {
      const d = await db().from("jogo_rank").delete().eq("jogo", c.jogo).eq("chave", chave);
      if (d.error) throw d.error;
      return res.status(200).json({ ok: true });
    }
    if (req.method === "POST" && c.pontos !== undefined) {
      const nome = limpar(c.nome, 16), cidade = limpar(c.cidade, 40);
      if (!nome) return res.status(400).json({ campo: "nome", error: "Usa só letras no nome, de 2 a 16." });
      if (feio(nome)) return res.status(400).json({ campo: "nome", error: "Esse nome não dá. Escolhe outro." });
      if (!cidade || feio(cidade, true)) return res.status(400).json({ campo: "cidade", error: "Escreve o nome da tua cidade, só com letras." });
      const { pontos, tempo } = c;
      if (!Number.isInteger(pontos) || pontos < 1 || pontos > 5000 || typeof tempo !== "number" || !(tempo >= 0 && tempo <= 3600) || pontos > JOGOS[c.jogo](tempo)) {
        return res.status(400).json({ error: "Placar inválido." });
      }
      r = await db().rpc("jogo_rank_salvar", { p_jogo: c.jogo, p_chave: chave, p_nome: nome, p_cidade: tituloDaCidade(cidade), p_pontos: pontos });
    } else {
      r = await db().rpc("jogo_rank_lista", { p_jogo: c.jogo, p_chave: chave, p_limite: 50 });
    }
    if (r.error) throw r.error;
    return res.status(200).json(r.data);
  } catch (e) {
    console.error("[jogo-rank]", e.message || e);
    return res.status(503).json({ error: "Rank fora do ar agora." });
  }
}
