"use client";

import { useSyncExternalStore } from "react";

/**
 * Consulta de mídia (`matchMedia`) que acompanha mudanças, sem setState dentro
 * de effect. `servidor` é o valor usado no HTML gerado no build e na
 * hidratação; depois disso vale o do navegador.
 */
export function useMidia(consulta: string, servidor = false): boolean {
  return useSyncExternalStore(
    (aviso) => {
      const m = window.matchMedia(consulta);
      m.addEventListener("change", aviso);
      return () => m.removeEventListener("change", aviso);
    },
    () => window.matchMedia(consulta).matches,
    () => servidor,
  );
}

/**
 * Conexão ruim ou economia de dados ligada? Aí vídeo de fundo não vale o peso.
 * (`navigator.connection` não existe no Safari/Firefox: nesses, devolve false.)
 */
export function conexaoFraca(): boolean {
  if (typeof navigator === "undefined") return false;
  const c = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  if (!c) return false;
  return Boolean(c.saveData) || c.effectiveType === "slow-2g" || c.effectiveType === "2g";
}
