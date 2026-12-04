"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useConsentimento } from "@/lib/tracking/useConsentimento";

/** Consulta de mídia que acompanha mudanças (sem setState dentro de effect). */
function useMidia(consulta: string, servidor = false): boolean {
  return useSyncExternalStore(
    (aviso) => {
      const m = window.matchMedia(consulta);
      m.addEventListener("change", aviso);
      return () => m.removeEventListener("change", aviso);
    },
    () => window.matchMedia(consulta).matches,
    () => servidor,
  );
}

/** Economia de dados ligada no navegador? */
function economizaDados(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } })
    .connection;
  return Boolean(c?.saveData);
}

/**
 * Vídeo do YouTube como fundo de uma seção.
 *
 * Fica atrás do conteúdo (a seção precisa ser `relative isolate`). Só toca se
 * TODAS estas condições valerem; fora delas fica a imagem de capa (`poster`):
 * - o visitante aceitou os cookies (o player do YouTube grava dados no
 *   navegador; a política diz que só carrega com autorização ou clique);
 * - a tela é de computador ou tablet (no celular gastaria dados à toa);
 * - a pessoa não pediu menos movimento nem ligou a economia de dados;
 * - a seção está visível (sai da tela, o player é desmontado e para de gastar).
 *
 * Tem botão de pausar (acessibilidade: movimento automático precisa de parada).
 * Usa o domínio `youtube-nocookie.com`.
 */
export function YouTubeFundo({
  id,
  poster,
  className = "",
}: {
  /** ID do vídeo (o trecho depois de `youtu.be/`). */
  id: string;
  /** Imagem de capa em `public/`. Aparece antes e no lugar do vídeo. */
  poster: string;
  className?: string;
}) {
  const consent = useConsentimento();
  const telaGrande = useMidia("(min-width: 768px)");
  const menosMovimento = useMidia("(prefers-reduced-motion: reduce)", true);
  const ref = useRef<HTMLDivElement>(null);
  const [visivel, setVisivel] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([e]) => setVisivel(e.isIntersecting),
      { rootMargin: "120px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const podeTocar =
    consent === "granted" &&
    telaGrande &&
    !menosMovimento &&
    visivel &&
    !pausado &&
    !economizaDados();

  // O iframe entra com fade. Não dá pra confiar só no `load` do iframe: o
  // player do YouTube segura esse evento por muito tempo (ou nunca dispara em
  // alguns navegadores), e o vídeo ficaria invisível. Então vale o que vier
  // primeiro: `onLoad` ou 2,5 s depois de montar. Enquanto carrega, o próprio
  // player mostra a mesma capa do `poster`, então a troca não pisca.
  // Ao parar de tocar (pausa, saiu da tela), volta a esconder pro próximo fade.
  useEffect(() => {
    if (!podeTocar) return;
    const t = setTimeout(() => setPronto(true), 2500);
    return () => {
      clearTimeout(t);
      setPronto(false);
    };
  }, [podeTocar]);

  const src =
    `https://www.youtube-nocookie.com/embed/${id}` +
    `?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}&playsinline=1` +
    `&modestbranding=1&rel=0&iv_load_policy=3&disablekb=1&fs=0`;

  // Botão de pausa só aparece quando o vídeo pode tocar (ou está pausado por escolha).
  const mostraControle =
    consent === "granted" && telaGrande && !menosMovimento && !economizaDados();

  return (
    <>
      <div
        ref={ref}
        aria-hidden
        className={`absolute inset-0 -z-20 overflow-hidden [container-type:size] ${className}`}
      >
        <Image
          src={poster}
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
        {podeTocar && (
          <iframe
            src={src}
            title="Vídeo de fundo"
            tabIndex={-1}
            allow="autoplay; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setPronto(true)}
            // Cobre a seção inteira em 16:9 e cresce 30%, ancorado perto do
            // topo: o excesso sai por baixo e leva junto a legenda queimada do
            // pitch e os elementos que o YouTube desenha nas bordas.
            className={`pointer-events-none absolute left-1/2 top-1/2 max-w-none origin-[50%_25%] -translate-x-1/2 -translate-y-1/2 scale-[1.3] border-0 transition-opacity duration-1000 ${
              pronto ? "opacity-100" : "opacity-0"
            }`}
            style={{
              width: "max(100cqw, 177.78cqh)",
              height: "max(100cqh, 56.25cqw)",
            }}
          />
        )}
      </div>

      {mostraControle && (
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
