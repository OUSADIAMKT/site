"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type VideoCarrossel = { src: string; capa?: string; legenda: string };

/**
 * Carrossel de vídeos verticais: 4 lado a lado no desktop, 2 no celular,
 * rolagem lateral com encaixe e setas. Vídeos ficam em `public/videos/`.
 */
export function CarrosselVideos({ videos }: { videos: VideoCarrossel[] }) {
  const trilho = useRef<HTMLUListElement>(null);

  const rolar = (direcao: 1 | -1) => {
    const el = trilho.current;
    if (!el) return;
    el.scrollBy({ left: direcao * el.clientWidth * 0.75, behavior: "smooth" });
  };

  return (
    <div className="relative left-1/2 my-10 w-[min(1200px,94vw)] -translate-x-1/2">
      <ul
        ref={trilho}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-width:thin]"
      >
        {videos.map((v) => (
          <li
            key={v.src}
            className="w-[calc((100%-1rem)/2)] shrink-0 snap-start lg:w-[calc((100%-3rem)/4)]"
          >
            <video
              src={v.src}
              poster={v.capa}
              controls
              playsInline
              preload="none"
              className="aspect-[9/16] w-full rounded-lg border border-border bg-black object-cover"
            />
            <p className="mt-2 font-mono text-xs leading-snug text-cinza-ink">
              {v.legenda}
            </p>
          </li>
        ))}
      </ul>

      {videos.length > 2 && (
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => rolar(-1)}
            aria-label="Vídeos anteriores"
            className="grid h-10 w-10 place-items-center rounded-full border border-border text-cinza-ink transition-colors hover:border-amarelo hover:text-amarelo"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => rolar(1)}
            aria-label="Próximos vídeos"
            className="grid h-10 w-10 place-items-center rounded-full border border-border text-cinza-ink transition-colors hover:border-amarelo hover:text-amarelo"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
