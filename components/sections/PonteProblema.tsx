import { existsSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { YouTubeFundo } from "@/components/ui/YouTubeFundo";
import { VideoFundo } from "@/components/ui/VideoFundo";
import { BotaoPitch } from "@/components/ui/PitchModal";

/** Pitch da Ousadia Marketing, no canal oficial (youtu.be/CmS55MtoDlE). */
const VIDEO_ID = "CmS55MtoDlE";

/**
 * Vídeo de fundo próprio (leve, toca pra todo mundo). Gerado por
 * `node scripts/video-fundo.mjs` em `public/video/`. Conferido na hora do
 * build: se os três arquivos existirem, a seção usa eles; senão, cai no
 * player do YouTube (que só toca com cookies aceitos).
 */
const VIDEO_PROPRIO = [
  "ponte-fundo.mp4",
  "ponte-fundo-celular.mp4",
  "ponte-fundo-poster.jpg",
].every((f) => existsSync(path.join(process.cwd(), "public", "video", f)));

/** Arco de ponte desenhado sob a palavra "ponte" (animação em `globals.css`). */
function ArcoPonte() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 18"
      preserveAspectRatio="none"
      className="ponte-arco pointer-events-none absolute -bottom-3 left-0 h-4 w-full overflow-visible text-amarelo sm:-bottom-4 sm:h-5"
    >
      <path
        d="M1,18 L1,11 Q50,-7 99,11 L99,18"
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * Dobra "Por que a gente existe" da home: o vídeo do pitch ao fundo, os três
 * problemas em cartões de vidro e a ponte como resposta. O botão "Assistir ao
 * pitch" abre o vídeo completo, com som, numa janela.
 */
export function PonteProblema({
  problemas,
}: {
  problemas: { t: string; d: string }[];
}) {
  return (
    <section className="relative isolate overflow-hidden bg-ink-void">
      {VIDEO_PROPRIO ? (
        <VideoFundo
          src="/video/ponte-fundo.mp4"
          srcCelular="/video/ponte-fundo-celular.mp4"
          poster="/video/ponte-fundo-poster.jpg"
        />
      ) : (
        <YouTubeFundo id={VIDEO_ID} poster="/home/ponte-pitch-capa.webp" />
      )}
      {/* Escurece o vídeo: de cima pra baixo e, mais forte, do lado do texto. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-b from-ink-void/95 via-roxo-700/70 to-ink-void/95"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-void/85 via-ink-void/40 to-transparent"
      />
      <WaveDivider
        className="absolute inset-x-0 top-0 rotate-180"
        color="var(--roxo)"
      />

      <div className="container-site relative section-padding max-md:pb-28">
        <Reveal>
          <p className="eyebrow mb-4">Por que a gente existe</p>
          <h2 className="headline-section max-w-3xl text-white">
            A Amazônia tem produto, tem talento e tem história. O que falta é a{" "}
            <span className="relative inline-block text-amarelo">
              ponte
              <ArcoPonte />
            </span>
            .
          </h2>
        </Reveal>

        <ol className="mt-14 grid gap-5 md:grid-cols-3">
          {problemas.map((p, i) => (
            <li key={p.t} className="contents">
              <Reveal delay={i * 0.08} className="h-full">
                <article className="group h-full rounded-2xl border border-white/15 bg-white/[0.07] p-6 backdrop-blur-md transition-colors duration-300 hover:border-amarelo/60 hover:bg-white/[0.11]">
                  <span className="font-mono text-xs tracking-[0.22em] text-amarelo">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-display mt-3 text-xl text-white">{p.t}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/75">
                    {p.d}
                  </p>
                </article>
              </Reveal>
            </li>
          ))}
        </ol>

        <Reveal delay={0.25}>
          <div className="mt-14 grid gap-8 lg:grid-cols-[1.25fr_auto] lg:items-end">
            <p className="font-display max-w-2xl border-l-4 border-amarelo pl-5 text-xl text-white sm:text-2xl">
              Nosso foco é renda para quem cria. A valorização das cadeias da
              floresta é o que a gente quer construir junto com os negócios que
              atende.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/creators-da-amazonia" className="btn btn-primary whitespace-nowrap">
                Ver como a ponte funciona <ArrowRight size={16} />
              </Link>
              <BotaoPitch
                id={VIDEO_ID}
                titulo="Pitch da Ousadia Marketing"
                className="whitespace-nowrap"
              >
                Assistir ao pitch
              </BotaoPitch>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
