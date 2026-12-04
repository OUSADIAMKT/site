"use client";

import { useSyncExternalStore } from "react";
import {
  EVENTO_CONSENT,
  lerConsentimento,
  type Consentimento,
} from "@/lib/tracking/consent";

function assinar(aviso: () => void): () => void {
  window.addEventListener(EVENTO_CONSENT, aviso);
  window.addEventListener("storage", aviso); // outra aba mudou a escolha
  return () => {
    window.removeEventListener(EVENTO_CONSENT, aviso);
    window.removeEventListener("storage", aviso);
  };
}

/**
 * Escolha de cookies do visitante:
 * - `undefined`: ainda não sabemos (servidor e hidratação);
 * - `null`: nunca respondeu (o banner deve aparecer);
 * - `"granted"` / `"denied"`: respondeu.
 */
export function useConsentimento(): Consentimento | null | undefined {
  return useSyncExternalStore(assinar, lerConsentimento, () => undefined);
}
