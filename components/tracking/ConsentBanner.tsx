"use client";

import Link from "next/link";
import { gravarConsentimento } from "@/lib/tracking/consent";
import { useConsentimento } from "@/lib/tracking/useConsentimento";

/**
 * Aviso de cookies (LGPD): aparece até a pessoa escolher; a escolha fica
 * guardada e pode ser refeita em "Preferências de cookies", no rodapé.
 */
export function ConsentBanner() {
  // `null` = nunca respondeu. `undefined` (carregando) não mostra nada.
  const consent = useConsentimento();
  if (consent !== null) return null;

  return (
    <div
      role="dialog"
      aria-label="Aviso de cookies"
      data-no-print
      className="card-surface fixed inset-x-4 bottom-4 z-[60] max-w-md border border-border p-5 shadow-2xl sm:right-auto sm:left-5 sm:bottom-5"
    >
      <p className="text-sm text-foreground">
        A gente usa cookies para medir de onde vêm as visitas e mostrar anúncios
        da Ousadia a quem tem interesse. Só ativamos depois do seu OK.{" "}
        <Link
          href="/politica-de-privacidade#cookies"
          className="underline underline-offset-4 hover:text-amarelo"
        >
          Saiba mais
        </Link>
        .
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => gravarConsentimento("granted")}
        >
          Aceitar
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => gravarConsentimento("denied")}
        >
          Recusar
        </button>
      </div>
    </div>
  );
}
