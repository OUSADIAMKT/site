/**
 * Consentimento de cookies e medição (LGPD). Enquanto o visitante não aceitar,
 * nenhum script de terceiro carrega e nada é guardado no navegador além desta
 * própria escolha.
 */

export type Consentimento = "granted" | "denied";

const CHAVE = "ousadia-consent-v1";

/** Evento disparado em `window` sempre que a escolha muda. `detail` = nova escolha (null = reaberta). */
export const EVENTO_CONSENT = "ousadia:consent";

export function lerConsentimento(): Consentimento | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(CHAVE);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function gravarConsentimento(v: Consentimento): void {
  try {
    window.localStorage.setItem(CHAVE, v);
  } catch {
    // navegador sem armazenamento: a escolha vale só até recarregar
  }
  window.dispatchEvent(new CustomEvent(EVENTO_CONSENT, { detail: v }));
}

/** Reabre o banner (link "Preferências de cookies" do rodapé). */
export function reabrirPreferencias(): void {
  try {
    window.localStorage.removeItem(CHAVE);
  } catch {
    // ignora
  }
  window.dispatchEvent(new CustomEvent(EVENTO_CONSENT, { detail: null }));
}
