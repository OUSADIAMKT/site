"use client";

import { Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Botão que abre o vídeo com som numa janela. O player só carrega depois do
 * clique, então vale para quem não aceitou cookies (a política do site diz que
 * o YouTube só carrega com clique ou autorização).
 */
export function BotaoPitch({
  id,
  titulo,
  children,
  className = "",
}: {
  id: string;
  titulo: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const botaoFechar = useRef<HTMLButtonElement>(null);
  const botaoAbrir = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const abriu = botaoAbrir.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    botaoFechar.current?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    window.addEventListener("keydown", aoTeclar);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", aoTeclar);
      abriu?.focus();
    };
  }, [aberto]);

  return (
    <>
      <button
        ref={botaoAbrir}
        type="button"
        onClick={() => setAberto(true)}
        className={`btn btn-secondary ${className}`}
      >
        <Play size={16} aria-hidden /> {children}
      </button>

      {aberto &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={titulo}
            data-no-print
            className="fixed inset-0 z-[80] grid place-items-center bg-ink-void/90 p-4 backdrop-blur-sm"
            onClick={() => setAberto(false)}
          >
            <div
              className="relative w-full max-w-4xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                ref={botaoFechar}
                type="button"
                onClick={() => setAberto(false)}
                aria-label="Fechar vídeo"
                className="absolute -top-12 right-0 grid h-10 w-10 place-items-center rounded-full border border-white/30 text-white hover:border-amarelo hover:text-amarelo"
              >
                <X size={18} />
              </button>
              <div className="aspect-video overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                  title={titulo}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="h-full w-full border-0"
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
