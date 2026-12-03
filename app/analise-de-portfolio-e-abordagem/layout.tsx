import type { ReactNode } from "react";

/**
 * Tema Laranja Urucum + Azul Rio Xingu (ver `[data-tema="mapa"]` em
 * globals.css) — cor oficial de "Análise de portfólio" no Manual de
 * Identidade Visual "Juliana Araújo — Amazônia Tropical" (seção 06).
 */
export default function TemaMapaLayout({ children }: { children: ReactNode }) {
  return <div data-tema="mapa">{children}</div>;
}
