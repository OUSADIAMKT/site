import type { ReactNode } from "react";

/**
 * Primeiros Passos de IA para Empreendedores: tema "neon-azul", o mesmo neon
 * da Oficina Destrave com o verde trocado por azul (ver
 * `[data-tema="neon-azul"]` em globals.css). Pedido do usuário em 01/01/2027.
 */
export default function IaParaEmpreendedoresLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <div data-tema="neon-azul">{children}</div>;
}
