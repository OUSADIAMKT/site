/**
 * Rastreamento do site (pixel da Meta e, opcionalmente, Google Analytics 4).
 * Nada daqui carrega sem o aceite do visitante (ver `consent.ts`).
 *
 * O ID do pixel é público: aparece no código de qualquer página que o use.
 * O token da API de Conversões NÃO é: nunca entra neste repositório.
 */

/** Conjunto de dados "SITE OUSADIA" (conta OUSADIA 01), criado em 03/12/2026. */
export const META_PIXEL_ID =
  process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "4703112423305737";

/**
 * Google Analytics 4 (`G-XXXXXXXXXX`). Vazio = não carrega. É ele que mostra de
 * onde vem o tráfego orgânico (Instagram, Google, YouTube...); o pixel da Meta
 * enxerga bem só o que vem de anúncio da Meta.
 */
export const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID ?? "";

/** Domínio onde o pixel grava os cookies `_fbp` e `_fbc` (pra apagar na recusa). */
export const DOMINIO_COOKIES = ".ousadiamarketing.com.br";
