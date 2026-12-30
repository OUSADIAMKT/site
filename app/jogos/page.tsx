import type { Metadata } from "next";
import Image from "next/image";
import { Play } from "lucide-react";
import { VideoJogo } from "@/components/jogos/VideoJogo";
import { PageHero } from "@/components/sections/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { JOGOS, urlDoJogo } from "@/lib/jogos";

/**
 * Vitrine dos jogos. Os cards saem de `lib/jogos.ts`.
 * No menu como "Gamer" (26/12/2026). Fora do sitemap e do Google por enquanto.
 */
export const metadata: Metadata = {
  title: "Jogos",
  description: "Jogos feitos pela Ousadia para jogar no celular ou no computador, direto no navegador.",
  alternates: { canonical: "/jogos" },
  robots: { index: false, follow: true },
  openGraph: {
    title: "Jogos da Ousadia",
    description: "Para jogar no celular ou no computador, direto no navegador.",
    images: [{ url: "/jogos/Kalhambeque/capa-34.jpg", width: 1200, height: 630, alt: "Clube Kalhambeque Maluco, jogo de corrida" }],
  },
};

export default function JogosPage() {
  return (
    <>
      <PageHero
        eyebrow="Jogos"
        title={
          <>
            Jogos da <span className="text-amarelo">Ousadia</span>
          </>
        }
        lead="Direto no navegador, no celular ou no computador. Sem baixar nada."
        motif="river"
      />
      <section className="section-padding">
        <ul className="container-site grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {JOGOS.map((jogo) => (
            <li key={jogo.pasta}>
              <Reveal className="@container relative h-full">
                {/* <a> comum: o jogo é uma página estática fora do Next. */}
                <a
                  href={urlDoJogo(jogo)}
                  className="card-surface group flex h-full flex-col overflow-hidden"
                >
                  <Image
                    src={`${urlDoJogo(jogo)}${jogo.capa ?? "og.jpg"}`}
                    alt=""
                    width={1200}
                    height={630}
                    className="aspect-[1200/630] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="font-display text-2xl">{jogo.nome}</h2>
                    <p className="mt-3 text-sm text-cinza-ink">{jogo.descricao}</p>
                    <p className="mt-4 text-xs text-cinza-ink">{jogo.etiquetas.join(" · ")}</p>
                    <span className="mt-auto inline-flex items-center gap-2 pt-6 font-semibold text-amarelo">
                      <Play size={16} aria-hidden /> Jogar
                    </span>
                  </div>
                </a>
                {/* Fora do <a>: botão dentro de link não é HTML válido. */}
                {(jogo.trailer || jogo.tutorial) && (
                  <div className="absolute left-28 bottom-3.5 flex gap-2">
                    {jogo.trailer && (
                      <VideoJogo tipo="Trailer" id={jogo.trailer} jogo={jogo.nome} vertical={jogo.trailerVertical} />
                    )}
                    {jogo.tutorial && <VideoJogo tipo="Tutorial" id={jogo.tutorial} jogo={jogo.nome} />}
                  </div>
                )}
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
