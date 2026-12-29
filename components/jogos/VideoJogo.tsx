"use client";

import { useRef, useState } from "react";
import { Clapperboard, GraduationCap, X } from "lucide-react";

/**
 * Botão de vídeo ("Trailer" ou "Tutorial") do card do jogo. Abre o vídeo do YouTube por cima da página.
 *
 * O iframe só entra depois do clique (mesma ideia do `YouTubeLite`) e sai ao
 * fechar, o que também para o som. `<dialog>` nativo: já cuida do foco, do Esc
 * e de bloquear o fundo.
 */
export function VideoJogo({
  id,
  jogo,
  tipo,
  vertical = false,
}: {
  id: string;
  jogo: string;
  tipo: "Trailer" | "Tutorial";
  vertical?: boolean;
}) {
  const janela = useRef<HTMLDialogElement>(null);
  const Icone = tipo === "Trailer" ? Clapperboard : GraduationCap;
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setAberto(true);
          janela.current?.showModal();
        }}
        aria-label={`Assistir ao ${tipo.toLowerCase()} de ${jogo}`}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-amarelo/50 bg-ink-void/60 px-3 text-sm font-semibold text-amarelo transition-colors hover:bg-amarelo hover:text-[#1a0b2e]"
      >
        {/* No card estreito, só o texto: cabem os dois botões ao lado de "Jogar". */}
        <Icone size={18} aria-hidden className="hidden @min-[21rem]:block" /> {tipo}
      </button>
      <dialog
        ref={janela}
        aria-label={`${tipo} de ${jogo}`}
        onClose={() => setAberto(false)}
        // Clique fora do vídeo fecha: o alvo só é o próprio dialog no fundo.
        onClick={(e) => e.target === e.currentTarget && janela.current?.close()}
        className={`m-auto overflow-visible bg-transparent p-0 backdrop:bg-black/80 ${
          // Em pé, quem manda é a altura da tela (sobra espaço para o botão de fechar).
          vertical ? "w-[min(90vw,calc((100dvh-6rem)*9/16))]" : "w-[min(94vw,64rem)]"
        }`}
      >
        <button
          type="button"
          onClick={() => janela.current?.close()}
          aria-label={`Fechar ${tipo.toLowerCase()}`}
          className="mb-3 ml-auto grid h-11 w-11 place-items-center rounded-full bg-white text-[#1a0b2e]"
        >
          <X size={22} aria-hidden />
        </button>
        {aberto && (
          <iframe
            className={`w-full rounded-xl bg-black ${vertical ? "aspect-9/16" : "aspect-video"}`}
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={`${tipo} de ${jogo}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}
      </dialog>
    </>
  );
}
