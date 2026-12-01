import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { PageHero } from "@/components/sections/PageHero";
import { CtaFinal } from "@/components/sections/CtaFinal";
import { FaqList, FaqJsonLd } from "@/components/sections/Faq";
import { ContentSlot, MediaSlot } from "@/components/ui/MediaSlot";
import { GrafismoDiamonds, Paddle } from "@/components/ui/Motifs";
import { SITE, TEMPLATE_PORTFOLIO_NO_GOOGLE, waTemplatePortfolioUgc } from "@/lib/site";

export const metadata: Metadata = {
  title: "Template Portfólio UGC | Juliana Araújo",
  description:
    "13 templates prontos no Canva pra você montar seu portfólio de UGC Creator e apresentar seu trabalho às marcas, mesmo começando do zero.",
  alternates: { canonical: `${SITE.url}/template-portfolio-ugc` },
  ...(TEMPLATE_PORTFOLIO_NO_GOOGLE ? {} : { robots: { index: false, follow: true } }),
};

/**
 * Página de vendas do Template Portfólio UGC (13 modelos no Canva, da Juh).
 * Segue a identidade do site (amarelo/roxo/ink), igual às outras páginas de
 * produto (`/mapa-do-ugc`, `/mentoria-viver-do-digital`).
 *
 * Pendências reais, por isso os `ContentSlot`/`MediaSlot`:
 * - Preço e forma de venda (checkout ou só WhatsApp) ainda não definidos.
 * - De 13 templates, só o Template 3 foi liberado pra visualização pela Juh
 *   (os outros 12 estão como "visualizar" no Canva dela, não como cópia) —
 *   por isso os outros 12 ficam com preview pendente até ela compartilhar a
 *   imagem real ou liberar o acesso de edição.
 * Toda CTA cai no WhatsApp da Juh.
 */

const GUIA_DE_USO = [
  "Troque a foto de capa pela sua",
  "Troque “SEU NOME” pelo seu nome e pelo seu @ do Instagram",
  "Atualize a bio / o posicionamento: quem você é e o que você faz",
  "Adicione as marcas que você já atendeu",
  "Adicione os links do seu portfólio e das suas redes sociais",
  "Revise as cores e fontes antes de exportar",
  "Exporte como PDF pra enviar às marcas",
];

const PARA_QUEM = [
  "Você já grava conteúdo, mas nunca teve um portfólio pra mostrar às marcas",
  "Você tem prints de campanhas aprovadas espalhados no celular, sem organização",
  "Você quer parecer profissional sem precisar contratar um designer",
  "Você não sabe desenhar no Canva do zero e prefere partir de um modelo pronto",
];

const FAQ = [
  {
    q: "Preciso saber usar o Canva?",
    a: "O básico ajuda, mas não precisa ser avançada. É só abrir o template, fazer uma cópia e trocar os textos e fotos pelos seus — o guia de uso explica passo a passo.",
  },
  {
    q: "O Canva precisa ser pago (Canva Pro)?",
    a: "A maioria dos templates funciona na versão gratuita do Canva. Alguns elementos específicos (fontes, fotos de banco) podem pedir o Canva Pro — confirme isso ao abrir cada modelo.",
  },
  {
    q: "Posso escolher só um template ou levo os 13?",
    a: "Você recebe acesso aos 13 de uma vez, pra escolher o que combina mais com o seu estilo. Pode usar mais de um, inclusive — um pro Instagram, outro em PDF pra mandar por e-mail, por exemplo.",
  },
  {
    q: "Posso repassar o template pra outra pessoa?",
    a: "Não. O material é de uso individual — é proibido repassar os links originais ou o arquivo para outras pessoas.",
  },
  {
    q: "Como recebo o acesso?",
    a: "Depois de confirmar com a Juh pelo WhatsApp, você recebe os links dos 13 templates e as instruções de como fazer a cópia de cada um.",
  },
];

export default function TemplatePortfolioUgcPage() {
  const waHref = waTemplatePortfolioUgc();

  const produtoJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Template Portfólio UGC",
    description:
      "13 templates editáveis no Canva para UGC Creators montarem um portfólio profissional e apresentarem seu trabalho às marcas.",
    brand: { "@type": "Person", name: "Juliana Araújo" },
    inLanguage: "pt-BR",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(produtoJsonLd) }}
      />
      <FaqJsonLd items={FAQ} />

      <PageHero
        eyebrow="Template · Juliana Araújo"
        motif="river"
        title={
          <>
            Seu trabalho merece uma{" "}
            <span className="text-amarelo">vitrine profissional</span>.
          </>
        }
        lead="13 templates prontos no Canva pra você montar seu portfólio de UGC Creator e apresentar seu trabalho às marcas — mesmo começando do zero, sem precisar contratar um designer."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <a href={waHref} className="btn btn-primary">
            Quero o Template Portfólio UGC <ArrowRight size={16} />
          </a>
        </div>
      </PageHero>

      {/* Por que ter um portfólio */}
      <section className="relative overflow-hidden bg-ink section-padding">
        <Paddle className="motif motif-soft text-amarelo right-[8%] top-12 hidden w-20 rotate-6 lg:block" />
        <div className="container-site relative max-w-3xl">
          <Reveal>
            <p className="eyebrow mb-4">Antes da primeira mensagem</p>
            <h2 className="headline-section max-w-2xl">
              A marca decide em segundos se continua olhando o seu trabalho
            </h2>
          </Reveal>
          <Reveal delay={0.06}>
            <div className="text-body mt-8 space-y-5 text-lg">
              <p>
                Você já grava, já testa produto, já manda mensagem pra marca —
                mas na hora de mostrar o que já fez, são prints soltos no
                celular, sem ordem e sem cara de profissional.
              </p>
              <p>
                Um portfólio organizado muda essa primeira impressão.{" "}
                <strong className="font-semibold text-foreground">
                  Não é sobre ter muito conteúdo, é sobre apresentar bem o que
                  você já tem.
                </strong>
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* O que vem no template */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--ink)"
        />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">O que você recebe</p>
            <h2 className="headline-section max-w-2xl">
              13 templates editáveis no Canva
            </h2>
            <p className="text-body mt-5 max-w-2xl">
              Modelos prontos pra você fazer uma cópia, trocar pelas suas fotos
              e textos, e exportar como PDF pra mandar às marcas.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 13 }, (_, i) => i + 1).map((n, i) => (
              <Reveal key={n} delay={(i % 5) * 0.05}>
                <div className="card-surface flex h-full flex-col gap-3 p-4">
                  <span className="font-display text-2xl text-amarelo">
                    {String(n).padStart(2, "0")}
                  </span>
                  <MediaSlot
                    kind="foto"
                    ratio="aspect-[16/10]"
                    label={`Preview real do Template ${n} — pendente até a Juh liberar o acesso ou mandar a imagem.`}
                  />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Guia de uso */}
      <section className="relative overflow-hidden bg-roxo section-padding">
        <GrafismoDiamonds
          color="#ffffff"
          className="absolute inset-0 opacity-[0.04]"
        />
        <div className="container-site relative max-w-2xl">
          <Reveal>
            <p className="eyebrow mb-4">Guia rápido</p>
            <h2 className="headline-section">Como usar seu template</h2>
          </Reveal>
          <ol className="mt-10 space-y-5">
            {GUIA_DE_USO.map((passo, i) => (
              <Reveal key={passo} delay={i * 0.04}>
                <li className="flex gap-5 border-b border-white/10 pb-5">
                  <span className="font-display w-10 shrink-0 text-2xl text-amarelo">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-body pt-1">{passo}</span>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Para quem é */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--roxo)"
        />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Público</p>
            <h2 className="headline-section">Pra quem é este template</h2>
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {PARA_QUEM.map((p, i) => (
              <Reveal key={p} delay={i * 0.06}>
                <div className="card-surface flex h-full gap-3 p-7">
                  <Check size={18} className="mt-0.5 shrink-0 text-floresta-deep" />
                  <p className="text-body text-sm">{p}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Quem conduz */}
      <section className="relative overflow-hidden bg-ink-void section-padding">
        <div className="container-site relative">
          <div className="grid items-center gap-12 lg:grid-cols-[.85fr_1.15fr]">
            <Reveal>
              <Image
                src="/mapa-do-ugc/juh-perfil.webp"
                alt="Juliana Araújo, UGC Creator da Amazônia"
                width={1498}
                height={1000}
                className="w-full rounded-2xl border-2 border-amarelo object-cover shadow-[0_24px_60px_rgba(0,0,0,.35)]"
              />
            </Reveal>
            <Reveal delay={0.08}>
              <div>
                <p className="eyebrow mb-4">Quem criou</p>
                <h2 className="headline-section max-w-xl">
                  Prazer, eu sou a <span className="text-amarelo">Juh</span>.
                </h2>
                <div className="mt-6 flex flex-wrap gap-2">
                  {["UGC Creator da Amazônia", "70+ marcas atendidas"].map(
                    (t) => (
                      <span
                        key={t}
                        className="rounded-full border border-amarelo/50 bg-amarelo/10 px-4 py-1.5 font-mono text-xs text-amarelo"
                      >
                        {t}
                      </span>
                    ),
                  )}
                </div>
                <div className="text-body mt-6 space-y-4">
                  <p>
                    Esses são os mesmos templates que eu uso pra apresentar meu
                    trabalho às marcas. Organizei e deixei prontos pra você não
                    precisar começar do zero no Canva.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Investimento */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--ink-void)"
        />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4 text-center">Investimento</p>
            <h2 className="headline-section mx-auto max-w-2xl text-center">
              13 templates, prontos pra copiar e editar
            </h2>
          </Reveal>
          <div className="mx-auto mt-12 max-w-xl">
            <Reveal>
              <div className="card-surface flex flex-col items-center gap-5 p-8 text-center">
                <ContentSlot label="Preço e forma de venda (checkout ou só WhatsApp) — ainda não definidos pela Juh." />
                <a href={waHref} className="btn btn-primary w-full justify-center">
                  Quero o Template Portfólio UGC <ArrowRight size={16} />
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative overflow-hidden bg-ink">
        <div className="container-site relative section-padding max-w-3xl">
          <Reveal>
            <p className="eyebrow mb-4">Dúvidas</p>
            <h2 className="headline-section mb-10">Perguntas frequentes</h2>
          </Reveal>
          <FaqList items={FAQ} />
        </div>
      </section>

      <CtaFinal
        title={
          <>
            Sua história pode virar{" "}
            <span className="text-amarelo">oportunidade</span>.
          </>
        }
        lead="Escolha o template que mais combina com o seu jeito, faça a cópia e deixe com a sua cara."
        ctaLabel="Quero o Template Portfólio UGC"
        href={waHref}
        waveColor="var(--ink)"
        microcopy="O botão abre o WhatsApp da Juh."
      />
    </>
  );
}
