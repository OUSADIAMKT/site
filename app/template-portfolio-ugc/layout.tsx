import type { ReactNode } from "react";

/**
 * Tema Roxo Flor + Rosa Vitória-Régia (ver `[data-tema="flor"]` em
 * globals.css) — cor oficial de "Template Portfólio UGC / Site" no Manual de
 * Identidade Visual "Juliana Araújo — Amazônia Tropical" (seção 06).
 */
export default function TemaFlorLayout({ children }: { children: ReactNode }) {
  return <div data-tema="flor">{children}</div>;
}
