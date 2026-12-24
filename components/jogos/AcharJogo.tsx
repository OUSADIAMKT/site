"use client";

import { useEffect } from "react";
import { JOGOS, urlDoJogo } from "@/lib/jogos";

/**
 * Usado na 404: o servidor diferencia maiúsculas, então `/jogos/kalhambeque`
 * não acha a pasta `Kalhambeque`. Aqui o visitante é levado ao endereço certo.
 */
export function AcharJogo() {
  useEffect(() => {
    const m = /^\/jogos\/([^/]+)\/?$/i.exec(window.location.pathname);
    const jogo = m && JOGOS.find((j) => j.pasta.toLowerCase() === m[1].toLowerCase());
    if (jogo && jogo.pasta !== m[1]) {
      window.location.replace(urlDoJogo(jogo) + window.location.hash);
    }
  }, []);
  return null;
}
