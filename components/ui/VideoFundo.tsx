"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { conexaoFraca, useMidia } from "@/lib/useMidia";

/**
 * Vídeo de fundo hospedado no próprio site: toca para todo mundo (celular e
 * computador, sem depender de cookies, porque não há terceiro envolvido) e
 * pesa pouco.
 *
 * Como fica leve:
 * - arquivo curto (loop de ~12 s), mudo, comprimido; no celular vai uma
 *   versão menor (`srcCelular`);
 * - não baixa nada até a seção chegar perto da tela (fica a capa);
 * - pausa quando sai da tela e retoma quando volta (não baixa de novo);
 * - com "reduzir movimento", economia de dados ou conexão 2G, fica só a capa;
 * - botão de pausa (acessibilidade: movimento automático precisa de parada).
 *
 * A seção que usa precisa ser `relative isolate`. Para gerar os arquivos:
 * `node scripts/video-fundo.mjs` (ver `public/video/README.md`).
 */
export function VideoFundo({
  src,
  srcCelular,
  poster,
  className = "",
}: {
  /** MP4 para telas a partir de 768px. */
  src: string;
  /** MP4 menor para telas estreitas. */
  srcCelular: string;
  /** Imagem de capa: aparece antes do vídeo e no lugar dele quando não toca. */
  poster: string;
  className?: string;
}) {
  const telaGrande = useMidia("(min-width: 768px)");
  const menosMovimento = useMidia("(prefers-reduced-motion: reduce)", true);
  const caixa = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  // `perto`: já chegou perto da tela alguma vez (aí monta o <video> e baixa).
  // `visivel`: está na tela agora (aí toca; fora, pausa).
  const [perto, setPerto] = useState(false);
  const [visivel, setVisivel] = useState(false);
  const [pausado, setPausado] = useState(false);
  // `tocando`: já começou a rodar (a partir daí o quadro fica; pausa não volta à capa).
  const [tocando, setTocando] = useState(false);

  useEffect(() => {
    const el = caixa.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([e]) => {
        setVisivel(e.isIntersecting);
        if (e.isIntersecting) setPerto(true);
      },
      // Começa a baixar um pouco antes de a seção aparecer.
      { rootMargin: "250px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const permitido = !menosMovimento && !conexaoFraca();
  const montar = permitido && perto;
  const arquivo = telaGrande ? src : srcCelular;

  // Toca/pausa conforme a visibilidade e o botão. `play()` pode ser recusado
  // (ex.: modo de economia de bateria do iPhone): aí fica a capa e pronto.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (visivel && !pausado) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [visivel, pausado, montar, arquivo]);

  return (
    <>
      <div
        ref={caixa}
        aria-hidden
        className={`absolute inset-0 -z-20 overflow-hidden ${className}`}
      >
        <Image
          src={poster}
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
        {montar && (
          <video
            // `key` recria o elemento se a tela mudar de tamanho (troca de arquivo).
            key={arquivo}
            ref={video}
            src={arquivo}
            poster={poster}
            muted
            loop
            playsInline
            preload="auto"
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
            onPlaying={() => setTocando(true)}
            // Só aparece (com fade) quando de fato começou a tocar; até lá, a capa.
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
              tocando ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
      </div>

      {permitido && perto && (
        <button
          type="button"
          onClick={() => setPausado((p) => !p)}
          aria-pressed={pausado}
          aria-label={pausado ? "Reproduzir vídeo de fundo" : "Pausar vídeo de fundo"}
          data-no-print
          className="absolute bottom-5 left-5 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-ink-void/60 text-white backdrop-blur transition-colors hover:border-amarelo hover:text-amarelo"
        >
          {pausado ? <Play size={16} /> : <Pause size={16} />}
        </button>
      )}
    </>
  );
}
