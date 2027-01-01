// GET  /api/painel-jogos                          quem está no rank dos jogos do site
// POST /api/painel-jogos  { jogo, chave }         tira essa pessoa do rank daquele jogo
//
// Só o operador: o rank é do site da Ousadia, não de um cliente. Serve para tirar
// nome feio ou placar falso que passou pelo filtro de api/jogo-rank.js. Tirar vale
// para a lista geral e para a da semana do mesmo jogo, como o "sair da lista" do jogo.

import { db } from "./_db.js";
import { barrouOperador } from "./_painel.js";

// Os jogos que têm rank, com o nome que aparece na tela.
export const JOGOS_DO_RANK = {
  "sos-banzeiro": "SOS Banzeiro",
  "pixel-fighter": "Arena Amazônia: torneio",
  "arena-j0": "Arena Amazônia: Jornada Iniciante",
  "arena-j1": "Arena Amazônia: Jornada Fácil",
  "arena-j2": "Arena Amazônia: Jornada Média",
  "arena-j3": "Arena Amazônia: Jornada Difícil",
  "arena-j4": "Arena Amazônia: Jornada Épica",
};
const DA_SEMANA = /-\d{4}w\d{2}$/;

export default async function handler(req, res) {
  if (await barrouOperador(req, res)) return;
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const r = await db().from("jogo_rank")
        .select("jogo, chave, nome, cidade, pontos, atingido_em")
        .order("atingido_em", { ascending: false })
        .limit(1000);
      if (r.error) throw r.error;
      const linhas = (r.data || []).filter((l) => !DA_SEMANA.test(l.jogo) && JOGOS_DO_RANK[l.jogo]);
      return res.status(200).json({ jogos: JOGOS_DO_RANK, linhas });
    }
    if (req.method === "POST") {
      const c = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      if (!Object.hasOwn(JOGOS_DO_RANK, c.jogo)) return res.status(400).json({ error: "Jogo desconhecido." });
      if (typeof c.chave !== "string" || !/^[a-z0-9]{16,40}$/.test(c.chave)) return res.status(400).json({ error: "Jogador inválido." });
      const d = await db().from("jogo_rank").delete().like("jogo", `${c.jogo}%`).eq("chave", c.chave);
      if (d.error) throw d.error;
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: "Método não permitido" });
  } catch (e) {
    console.error("[painel-jogos]", e.message || e);
    return res.status(503).json({ error: "O rank não respondeu agora." });
  }
}
