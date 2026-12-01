import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, Check, ExternalLink } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { PageHero } from "@/components/sections/PageHero";
import { CtaFinal } from "@/components/sections/CtaFinal";
import { FaqList } from "@/components/sections/Faq";
import { GrafismoDiamonds, Paddle } from "@/components/ui/Motifs";
import { SITE, PORTFOLIO_IA_NO_GOOGLE, waPortfolioProfissionalIa } from "@/lib/site";

export const metadata: Metadata = {
  title: "Portfólio Profissional com IA | Juliana Araújo",
  description:
    "Um site de portfólio profissional, feito sob medida com inteligência artificial — não um template, um site com a sua cara pra você apresentar seu trabalho às marcas.",
  alternates: { canonical: `${SITE.url}/portfolio-profissional-ia` },
  ...(PORTFOLIO_IA_NO_GOOGLE ? {} : { robots: { index: false, follow: true } }),
};

/**
 * Página de vendas do Portfólio Profissional com IA — produto diferente do
 * Template Portfólio UGC (que é um pacote de templates de Canva). Aqui é um
 * site de portfólio feito sob medida (código, não template), usando o
 * próprio site da Juh (https://ousadiamkt.github.io/ugc/portfolio/) como
 * exemplo real — com autorização dela, já que é o site dela mesma.
 *
 * R$ 197, pagamento único (confirmado pela Juh em 01/12) — sem mensalidade.
 * CTA principal leva ao checkout da Hero Spark (`COMPRA_URL`); o WhatsApp da
 * Juh fica como CTA secundária, pra dúvidas antes da compra.
 */

const EXEMPLO_URL = "https://ousadiamkt.github.io/ugc/portfolio/";

const DIFERENCIAIS = [
  {
    t: "Feito sob medida",
    d: "não é um template pra preencher — o site nasce com a sua história, suas marcas e seus vídeos.",
  },
  {
    t: "Sem precisar mexer em nada",
    d: "você manda as informações e as fotos, a gente monta. Nada de arrastar caixinha no Canva.",
  },
  {
    t: "Visual mais sofisticado",
    d: "Além do nível de um template pronto — identidade visual própria, animações e organização por nicho.",
  },
];

const PARA_QUEM = [
  "Você já tem um portfólio simples (ou nenhum) e quer um nível acima",
  "Você quer apresentar seus vídeos organizados por nicho, com uma identidade só sua",
  "Você não tem tempo (ou paciência) pra montar e editar um template sozinha",
];

const FAQ = [
  {
    q: "Qual a diferença pro Template Portfólio UGC?",
    a: "O template é um modelo pronto no Canva pra você mesma editar. O Portfólio Profissional com IA é um site feito sob medida pra você, com a sua identidade — você só manda o conteúdo.",
  },
  {
    q: "Eu preciso saber programar ou usar o Canva?",
    a: "Não. Você manda as fotos, os vídeos e as informações (bio, marcas, contato), e o site é entregue pronto.",
  },
  {
    q: "Tem mensalidade?",
    a: "Não. O valor é único: R$ 197, sem cobrança recorrente.",
  },
  {
    q: "Quanto tempo demora pra ficar pronto?",
    a: "Depende da fila de produção no momento — a Juh confirma o prazo com você pelo WhatsApp antes de fechar.",
  },
  {
    q: "Como recebo o acesso?",
    a: "Depois de confirmar com a Juh pelo WhatsApp, vocês combinam o conteúdo do site e ela entrega o link pronto.",
  },
];

/** Checkout do Portfólio Profissional com IA (Hero Spark). */
const COMPRA_URL: string | null =
  "https://pay.herospark.com/portfolio-profissional-com-ia-555823";

export default function PortfolioProfissionalIaPage() {
  const waHref = waPortfolioProfissionalIa();
  const ctaHref = COMPRA_URL ?? waHref;

  const produtoJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Portfólio Profissional com IA",
    description:
      "Site de portfólio feito sob medida com inteligência artificial para UGC Creators apresentarem seu trabalho às marcas.",
    brand: { "@type": "Person", name: "Juliana Araújo" },
    offers: {
      "@type": "Offer",
      price: "197",
      priceCurrency: "BRL",
    },
    inLanguage: "pt-BR",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(produtoJsonLd) }}
      />

      <PageHero
        eyebrow="Portfólio Profissional com IA · Juliana Araújo"
        motif="river"
        title={
          <>
            Um portfólio <span className="text-amarelo">feito pra você</span>,
            não um template pra preencher.
          </>
        }
        lead="Um site de portfólio profissional, feito sob medida com inteligência artificial, pra você apresentar seu trabalho às marcas num nível acima."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <a href={ctaHref} className="btn btn-primary">
            Quero meu Portfólio com IA <ArrowRight size={16} />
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

      {/* Diferenciais */}
      <section className="relative overflow-hidden bg-ink section-padding">
        <Paddle className="motif motif-soft text-amarelo right-[8%] top-12 hidden w-20 rotate-6 lg:block" />
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4">Por que é diferente</p>
            <h2 className="headline-section max-w-2xl">
              Não é um template. É o seu site.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {DIFERENCIAIS.map((d, i) => (
              <Reveal key={d.t} delay={i * 0.06}>
                <div className="card-surface flex h-full flex-col gap-3 p-6">
                  <Check size={18} className="shrink-0 text-floresta-deep" />
                  <p className="text-body text-sm">
                    <strong className="font-semibold text-foreground">
                      {d.t}
                    </strong>
                    , {d.d}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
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
              O meu próprio portfólio foi feito assim
            </h2>
            <p className="text-body mt-5 max-w-2xl">
              Esse é o site que eu uso pra apresentar meu trabalho às marcas —
              feito exatamente nesse formato.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            <Reveal>
              <figure className="overflow-hidden rounded-xl border-2 border-amarelo/55 bg-ink shadow-[0_14px_34px_rgba(0,0,0,.3)]">
                <Image
                  src="/portfolio-profissional-ia/exemplo-hero.webp"
                  alt="Capa do portfólio de Juliana Araújo, com foto, bio e números de resultado"
                  width={2160}
                  height={1550}
                  className="h-full w-full object-cover"
                />
              </figure>
            </Reveal>
            <Reveal delay={0.06}>
              <figure className="overflow-hidden rounded-xl border-2 border-amarelo/55 bg-ink shadow-[0_14px_34px_rgba(0,0,0,.3)]">
                <Image
                  src="/portfolio-profissional-ia/exemplo-grid.webp"
                  alt="Grade de vídeos do portfólio de Juliana Araújo, organizados por marca e nicho"
                  width={2160}
                  height={2500}
                  className="h-full w-full object-cover"
                />
              </figure>
            </Reveal>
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
                  Ver o portfólio completo
                </p>
                <p className="text-body mt-1 text-sm">
                  Juliana Araújo · Atriz e Creator na Amazônia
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
            <h2 className="headline-section">Pra quem é este portfólio</h2>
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
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--roxo)"
        />
        <div className="container-site relative section-padding grid gap-12 lg:grid-cols-[.9fr_1.1fr]">
          <Reveal>
            <div className="card-surface flex h-full flex-col items-center gap-5 p-8 text-center">
              <p className="eyebrow">Investimento</p>
              <h2 className="headline-section text-2xl">
                R$ 197 <span className="text-amarelo">pagamento único</span>
              </h2>
              <p className="text-body text-sm">
                Sem mensalidade. Um valor só, pelo site pronto.
              </p>
              <a href={ctaHref} className="btn btn-primary w-full justify-center">
                Quero meu Portfólio com IA <ArrowRight size={16} />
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
        lead="Um portfólio com a sua cara, pra apresentar seu trabalho às marcas com outro nível."
        ctaLabel="Quero meu Portfólio com IA"
        href={ctaHref}
        waveColor="var(--roxo)"
        microcopy={
          COMPRA_URL
            ? "O botão abre o checkout seguro."
            : "O botão abre o WhatsApp da Juh — ainda não existe checkout."
        }
      />
    </>
  );
}
