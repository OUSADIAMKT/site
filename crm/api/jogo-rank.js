// /api/jogo-rank: o rank dos jogos do site.
//
//   GET  ?jogo=sos-banzeiro          a lista
//   POST {jogo, chave}               a lista com a minha posição
//   POST {jogo, chave, nome, cidade, pontos, tempo}   entra ou melhora
//   POST {jogo, chave, apagar: true} sai da lista
//
// A resposta traz a lista geral no topo e, junto, `semana` (mesmo formato, zera
// toda segunda, no horário de Belém) e `cidades` (soma dos 5 melhores de cada).
// A semana mora na mesma tabela, com o jogo escrito como "sos-banzeiro-2026w53".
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
const JOGOS = {
  "sos-banzeiro": (s) => 15 + s * 3.5,
  "pixel-fighter": (s) => 120 + s * 35, // torneio: até 600 pontos por luta vencida
  // Arena Amazônia, Jornada: um rank por categoria (0 Iniciante a 4 Épico). Nomes à parte de
  // "pixel-fighter-", que a limpeza das semanas apagaria.
  // A conta do jogo (pontosJ): 1000 + até 2000 pelos golpes + até 2000 pela rapidez, que
  // só vale inteira até 10 minutos de luta e some aos 40. Jornada em menos de 1 minuto
  // de luta não existe.
  ...Object.fromEntries([0, 1, 2, 3, 4].map((d) => [`arena-j${d}`, (s) => (s < 60 ? 0 : 3000 + 2000 * Math.max(0, Math.min(1, (2400 - s) / 1800)))])),
};
const LIMITE = 240;
// Placar novo é mais raro que olhar a lista: uma partida termina a cada minuto ou mais.
// Folga para uma sala de aula inteira no mesmo IP, aperto para quem manda placar em rajada.
const LIMITE_PLACAR = 60;
const JANELA = 1000 * 60 * 10;
const tentativas = new Map();
const placares = new Map();

const PROIBIDAS = ["caralho", "porra", "buceta", "boceta", "xoxota", "piroca", "pirocudo", "rola", "pau", "penis", "cu", "cuzao", "cuzinho", "puta", "putinha", "puto", "viado", "viadinho", "bicha", "sapatao", "traveco", "arrombado", "foder", "foda", "fodase", "fdp", "merda", "bosta", "vagabunda", "vadia", "piranha", "macaco", "nazista", "hitler", "estupro", "estuprador", "pedofilo", "corno", "otario", "retardado", "mongol", "punheta", "gozada", "sexo", "xvideos", "pornhub"];
const CURTAS = new Set(["cu", "pau", "rola", "puto", "foda", "bicha", "macaco", "corno", "sexo", "mongol", "piranha", "bosta", "porra", "merda", "puta", "penis", "vadia"]);

const simples = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// "Pau d'Arco" é cidade.
const DE_CIDADE = new Set(["pau", "rola", "macaco", "piranha"]);

// Letra esticada ("puuuta") e diminutivo ou aumentativo ("merdinha", "putão") também
// contam. "Rolinha" é passarinho e "Painho" é pai.
const SUFIXOS = ["inha", "inho", "zinha", "zinho", "ao", "ona", "oes", "s", "es", "uda", "udo", "ada", "ado"];
const INOCENTES = new Set(["rolinha", "rolinhas", "painho", "bichos", "macacos"]);
const sem2 = (t) => t.replace(/([a-z])\1+/g, "$1");

function palavraFeia(w, cidade) {
  if (INOCENTES.has(w)) return false;
  return PROIBIDAS.some((p) => {
    if (cidade && DE_CIDADE.has(p)) return false;
    if (w === p) return true;
    if (p.length < 4) return false;
    const raiz = /[aeiou]$/.test(p) ? p.slice(0, -1) : p;
    return SUFIXOS.some((x) => w === p + x || w === raiz + x);
  });
}

export function feio(texto, cidade = false) {
  const t = simples(texto);
  const palavras = t.split(/[^a-z]+/).filter(Boolean);
  const junto = t.replace(/[^a-z]/g, "");
  const direto = (w) => palavraFeia(w, cidade);
  // A versão sem letra repetida só é conferida quando havia letra repetida: "Porã" não vira "porra".
  const esticado = (w) => sem2(w) !== w && PROIBIDAS.some((p) => !(cidade && DE_CIDADE.has(p)) && sem2(p) === sem2(w)) || (sem2(w) !== w && palavraFeia(sem2(w), cidade));
  return palavras.some((w) => direto(w) || esticado(w)) || direto(junto) || esticado(junto)
    || PROIBIDAS.some((p) => !(cidade && DE_CIDADE.has(p)) && !CURTAS.has(p) && p.length > 4 && (junto.includes(p) || sem2(junto).includes(sem2(p))));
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

function excedeu(ip, mapa = tentativas, limite = LIMITE) {
  const agora = Date.now();
  const r = mapa.get(ip);
  if (!r || agora - r.desde > JANELA) {
    mapa.set(ip, { contagem: 1, desde: agora });
    if (mapa.size > 5000) for (const [k, v] of mapa) if (agora - v.desde > JANELA) mapa.delete(k);
    return false;
  }
  r.contagem += 1;
  return r.contagem > limite;
}

/** Semana ISO no horário de Belém (UTC-3): "2026w53". */
export function semanaDe(ms = Date.now()) {
  const d = new Date(ms - 3 * 3600_000);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); // quinta da mesma semana
  const ano = d.getUTCFullYear();
  const n = Math.ceil(((d - Date.UTC(ano, 0, 1)) / 86400_000 + 1) / 7);
  return `${ano}w${String(n).padStart(2, "0")}`;
}

let limpou = null;
/** Nome e cidade não ficam guardados depois que a semana passa. */
async function limparSemanas(jogo, atual) {
  if (limpou === atual) return;
  limpou = atual;
  const d = await db().from("jogo_rank").delete().like("jogo", `${jogo}-%`).neq("jogo", atual);
  if (d.error) throw d.error;
}

/** O que é enfeite não derruba o rank: se falhar, a resposta sai sem ele. */
async function talvez(promessa) {
  try {
    const r = await promessa;
    return r?.error ? null : r?.data ?? null;
  } catch { return null; }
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
    let r, semana;
    const jogoSemana = `${c.jogo}-${semanaDe()}`;
    if (req.method === "POST" && c.apagar === true) {
      const d = await db().from("jogo_rank").delete().like("jogo", `${c.jogo}%`).eq("chave", chave);
      if (d.error) throw d.error;
      return res.status(200).json({ ok: true });
    }
    if (req.method === "POST" && c.pontos !== undefined) {
      if (excedeu(ip, placares, LIMITE_PLACAR)) return res.status(429).json({ error: "Muito placar seguido. Tenta daqui a pouco." });
      const nome = limpar(c.nome, 16), cidade = limpar(c.cidade, 40);
      if (!nome) return res.status(400).json({ campo: "nome", error: "Usa só letras no nome, de 2 a 16." });
      if (feio(nome)) return res.status(400).json({ campo: "nome", error: "Esse nome não dá. Escolhe outro." });
      if (!cidade || feio(cidade, true)) return res.status(400).json({ campo: "cidade", error: "Escreve o nome da tua cidade, só com letras." });
      const { pontos, tempo } = c;
      if (!Number.isInteger(pontos) || pontos < 1 || pontos > 5000 || typeof tempo !== "number" || !(tempo >= 0 && tempo <= 3600) || pontos > JOGOS[c.jogo](tempo)) {
        return res.status(400).json({ error: "Placar inválido." });
      }
      r = await db().rpc("jogo_rank_salvar", { p_jogo: c.jogo, p_chave: chave, p_nome: nome, p_cidade: tituloDaCidade(cidade), p_pontos: pontos });
      if (!r.error) {
        semana = await talvez(db().rpc("jogo_rank_salvar", { p_jogo: jogoSemana, p_chave: chave, p_nome: nome, p_cidade: tituloDaCidade(cidade), p_pontos: pontos }));
        await limparSemanas(c.jogo, jogoSemana).catch((e) => console.error("[jogo-rank] limpeza:", e.message || e));
      }
    } else {
      r = await db().rpc("jogo_rank_lista", { p_jogo: c.jogo, p_chave: chave, p_limite: 50 });
    }
    if (r.error) throw r.error;
    semana ??= await talvez(db().rpc("jogo_rank_lista", { p_jogo: jogoSemana, p_chave: chave, p_limite: 50 }));
    const cidades = await talvez(db().rpc("jogo_rank_cidades", { p_jogo: c.jogo }));
    return res.status(200).json({ ...r.data, semana, cidades });
  } catch (e) {
    console.error("[jogo-rank]", e.message || e);
    return res.status(503).json({ error: "Rank fora do ar agora." });
  }
}
