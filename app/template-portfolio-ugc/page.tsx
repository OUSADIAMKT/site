import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, Check, ExternalLink } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { PageHero } from "@/components/sections/PageHero";
import { CtaFinal } from "@/components/sections/CtaFinal";
import { FaqList } from "@/components/sections/Faq";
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
 * Versão enxuta (pedido da Juh em 01/12): nada dos 13 links confidenciais
 * aqui — esses ficam só na apostila que a Juh entrega depois da compra. Em vez
 * disso, mostra 3 prints reais do site publicado da Amanda Pimentel — aluna da
 * Juh, que autorizou divulgar o portfólio dela como exemplo (prints tirados
 * em 01/12/2026 de amandapimentelucg.my.canva.site).
 *
 * CTA principal leva ao checkout da Hero Spark (`COMPRA_URL`); o WhatsApp da
 * Juh fica como CTA secundária, pra dúvidas antes da compra.
 */

/** Site publicado com um dos templates, com autorização da Amanda pra divulgar. */
const EXEMPLO_URL = "https://amandapimentelucg.my.canva.site/";

/** Prints do site da Amanda (aluna da Juh), em public/template-portfolio-ugc/. */
const EXEMPLOS = [
  {
    src: "exemplo-hero.webp",
    w: 2880,
    h: 1800,
    alt: "Capa do portfólio da Amanda Pimentel, UGC Creator, feito com um dos templates",
  },
  {
    src: "exemplo-nicho.webp",
    w: 2880,
    h: 1670,
    alt: "Seção \"Portfólio por nicho\" do site da Amanda, com vídeos organizados por categoria (beleza, moda, propaganda)",
  },
  {
    src: "exemplo-servicos.webp",
    w: 2880,
    h: 1370,
    alt: "Seção de serviços do site da Amanda: UGC para Ads, UGC para e-commerce e Publi Post",
  },
];

const PARA_QUEM = [
  "Você já grava conteúdo, mas nunca teve um portfólio pra mostrar às marcas",
  "Você tem prints de campanhas aprovadas espalhados no celular, sem organização",
  "Você quer parecer profissional sem precisar contratar um designer",
];

const FAQ = [
  {
    q: "Preciso saber usar o Canva?",
    a: "O básico ajuda, mas não precisa ser avançada. É só abrir o template, fazer uma cópia e trocar os textos e fotos pelos seus.",
  },
  {
    q: "Posso escolher só um template ou levo os 13?",
    a: "Você recebe acesso aos 13 de uma vez, pra escolher o que combina mais com o seu estilo.",
  },
  {
    q: "Posso repassar o template pra outra pessoa?",
    a: "Não. O material é de uso individual — é proibido repassar os arquivos para outras pessoas.",
  },
  {
    q: "Como recebo o acesso?",
    a: "Depois da compra, você recebe os 13 templates e o guia de como fazer a cópia e editar cada um.",
  },
];

/** Checkout do Template Portfólio UGC (Hero Spark). */
const COMPRA_URL = "https://pay.herospark.com/oferta-555809";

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
          <a href={COMPRA_URL} className="btn btn-primary">
            Quero o Template Portfólio UGC <ArrowRight size={16} />
          </a>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
          >
            Tirar dúvidas no WhatsApp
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
            <p className="text-body mt-6 text-lg">
              Um portfólio organizado muda essa primeira impressão.{" "}
              <strong className="font-semibold text-foreground">
                Não é sobre ter muito conteúdo, é sobre apresentar bem o que
                você já tem.
              </strong>
            </p>
          </Reveal>
        </div>
      </section>

      {/* Exemplo real */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--ink)"
        />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Exemplo real</p>
            <h2 className="headline-section max-w-2xl">
              Um dos 13 templates, no ar
            </h2>
            <p className="text-body mt-5 max-w-2xl">
              O portfólio da Amanda Pimentel — nossa aluna — foi feito a
              partir de um dos templates. Ela toppou mostrar o site dela como
              exemplo.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {EXEMPLOS.map((e, i) => (
              <Reveal key={e.src} delay={i * 0.06}>
                <figure className="overflow-hidden rounded-xl border-2 border-amarelo/55 bg-ink shadow-[0_14px_34px_rgba(0,0,0,.3)]">
                  <Image
                    src={`/template-portfolio-ugc/${e.src}`}
                    alt={e.alt}
                    width={e.w}
                    height={e.h}
                    className="h-full w-full object-cover"
                  />
                </figure>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.1}>
            <a
              href={EXEMPLO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="card-surface mt-8 flex max-w-xl items-center justify-between gap-4 p-6 transition hover:border-amarelo"
            >
              <div>
                <p className="font-display text-base">
                  Ver o portfólio completo da Amanda
                </p>
                <p className="text-body mt-1 text-sm">
                  UGC Creator · Fortaleza, Ceará
                </p>
              </div>
              <ExternalLink size={20} className="shrink-0 text-amarelo" />
            </a>
          </Reveal>
        </div>
      </section>

      {/* Para quem é */}
      <section className="relative overflow-hidden bg-roxo section-padding">
        <GrafismoDiamonds
          color="#ffffff"
          className="absolute inset-0 opacity-[0.04]"
        />
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4">Público</p>
            <h2 className="headline-section">Pra quem é este template</h2>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {PARA_QUEM.map((p, i) => (
              <Reveal key={p} delay={i * 0.06}>
                <div className="card-surface flex h-full gap-3 p-6">
                  <Check size={18} className="mt-0.5 shrink-0 text-floresta-deep" />
                  <p className="text-body text-sm">{p}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Investimento + FAQ */}
      <section className="relative overflow-hidden bg-ink-void section-padding">
        <div className="container-site relative grid gap-12 lg:grid-cols-[.9fr_1.1fr]">
          <Reveal>
            <div className="card-surface flex h-full flex-col items-center gap-5 p-8 text-center">
              <p className="eyebrow">Investimento</p>
              <h2 className="headline-section text-2xl">
                13 templates, prontos pra copiar e editar
              </h2>
              <p className="text-body text-sm">
                Valor e condições de pagamento aparecem no checkout, na
                próxima tela.
              </p>
              <a
                href={COMPRA_URL}
                className="btn btn-primary w-full justify-center"
              >
                Quero o Template Portfólio UGC <ArrowRight size={16} />
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-cinza-ink underline underline-offset-4"
              >
                Prefere tirar dúvidas antes? Fale no WhatsApp
              </a>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div>
              <p className="eyebrow mb-4">Dúvidas</p>
              <FaqList items={FAQ} />
            </div>
          </Reveal>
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
        href={COMPRA_URL}
        waveColor="var(--ink-void)"
        microcopy="O botão abre o checkout seguro da Hero Spark."
      />
    </>
  );
}
