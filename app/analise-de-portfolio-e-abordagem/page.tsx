import type { Metadata } from "next";
import { ArrowRight, Check } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { PageHero } from "@/components/sections/PageHero";
import { CtaFinal } from "@/components/sections/CtaFinal";
import { FaqList } from "@/components/sections/Faq";
import { GrafismoDiamonds, Paddle } from "@/components/ui/Motifs";
import {
  ANALISE_PORTFOLIO_NO_GOOGLE,
  SITE,
  waAnaliseDePortfolioEAbordagem,
} from "@/lib/site";

export const metadata: Metadata = {
  title: "Análise de Portfólio e Abordagem | Juliana Araújo",
  description:
    "O método MAPA pra encontrar e abordar marcas, mais o que seu portfólio precisa ter pra abrir portas — direto da Apostila Mapa UGC Creator, da Juliana Araújo.",
  alternates: { canonical: `${SITE.url}/analise-de-portfolio-e-abordagem` },
  ...(ANALISE_PORTFOLIO_NO_GOOGLE ? {} : { robots: { index: false, follow: true } }),
};

/**
 * Página de vendas da Análise de Portfólio e Abordagem (R$ 197), recorte das
 * paradas 05 e 06 da Apostila Mapa UGC Creator da Juh
 * (ousadiamkt.github.io/apostilamapaugc) — não inventei nada aqui, é
 * conteúdo real já publicado nessa apostila (o que o portfólio precisa ter +
 * o Método MAPA de prospecção).
 *
 * Tema Laranja Urucum + Azul Rio Xingu (`data-tema="mapa"`), conforme o
 * Manual de Identidade Visual: "Análise de portfólio: laranja + azul Xingu —
 * clareza, ação e estratégia".
 *
 * CTA principal leva ao checkout da Hero Spark (`COMPRA_URL`); o WhatsApp da
 * Juh fica como CTA secundária, pra dúvidas antes da compra.
 */

const PORTFOLIO_TEM_QUE_TER = [
  { t: "Capa", d: "nome, “UGC Creator”, sua melhor foto e uma frase de impacto" },
  { t: "Quem sou eu", d: "mini bio em primeira pessoa e seu propósito" },
  { t: "Nichos", d: "até 5 nichos, com até 4 vídeos cada" },
  { t: "Galeria de fotos", d: "reais e espontâneas, nada de estúdio" },
  { t: "Processo de criação", d: "briefing → gravação → edição → entrega" },
  { t: "Por que me contratar", d: "seu diferencial, em poucas frases" },
  { t: "Feedbacks de marcas", d: "se ainda não tiver, pode deixar de fora" },
  { t: "Contato direto", d: "e-mail profissional e link do WhatsApp" },
];

const METODO_MAPA = [
  {
    letra: "M",
    t: "Mapear",
    d: "Achar as marcas: plataformas de campanha, hashtags, biblioteca de anúncios, perfis relacionados e o mundo real (feiras, lojas, eventos).",
  },
  {
    letra: "A",
    t: "Alinhar",
    d: "Ver se a marca combina com você antes de abordar — pra não perder tempo com quem não é o seu público.",
  },
  {
    letra: "P",
    t: "Prospectar",
    d: "Abordar do jeito certo: pedir o e-mail do marketing com uma mensagem curta e personalizada, sem parecer iniciante.",
  },
  {
    letra: "A",
    t: "Acompanhar",
    d: "Proposta completa, valores por nível de experiência e follow-up — o que fazer quando a marca não responde.",
  },
];

const FERRAMENTAS = [
  "Mensagens prontas (pedindo e-mail, proposta e follow-up) pra copiar e personalizar",
  "Prompts prontos pra usar no Claude ou ChatGPT (bio, calendário, textos do portfólio, abordagem)",
  "Quadro de marcas pra organizar quem você já abordou e em que fase está cada conversa",
];

const FAQ = [
  {
    q: "Isso é o mesmo conteúdo da Imersão Mapa do UGC?",
    a: "É um recorte: as partes de portfólio e de abordagem de marcas (Método MAPA) da apostila da imersão, sem o restante do conteúdo (perfil, nicho e produção).",
  },
  {
    q: "Eu já tenho portfólio. Ainda vale a pena?",
    a: "Vale, principalmente pela parte de abordagem — o Método MAPA e as mensagens prontas servem mesmo pra quem já tem portfólio montado.",
  },
  {
    q: "Preciso saber usar Canva, Claude ou ChatGPT?",
    a: "Não precisa ser avançada. Os prompts já vêm prontos pra copiar e colar, só preenchendo as suas informações.",
  },
  {
    q: "A análise é feita pela Juh, personalizada pra mim?",
    a: "Não — é o método e as ferramentas em formato de apostila digital, pra você aplicar no seu próprio ritmo. Não é uma consultoria individual.",
  },
  {
    q: "Como recebo o acesso?",
    a: "Depois da compra, você recebe o link de acesso ao conteúdo.",
  },
];

/** Checkout da Análise de Portfólio e Abordagem (Hero Spark). */
const COMPRA_URL = "https://pay.herospark.com/analise-de-portfolio-e-abordagem-555837";

export default function AnaliseDePortfolioEAbordagemPage() {
  const waHref = waAnaliseDePortfolioEAbordagem();

  const produtoJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Análise de Portfólio e Abordagem",
    description:
      "Método MAPA para encontrar e abordar marcas, mais o que o portfólio de UGC precisa ter pra abrir portas.",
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
        eyebrow="Análise de Portfólio e Abordagem · Juliana Araújo"
        motif="river"
        title={
          <>
            Portfólio pronto e o{" "}
            <span className="text-amarelo">Método MAPA</span> pra abordar
            marcas sem travar.
          </>
        }
        lead="O que o seu portfólio precisa ter pra abrir portas, mais o passo a passo pra encontrar, alinhar, prospectar e acompanhar marcas — com mensagens e prompts prontos pra usar."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <a href={COMPRA_URL} className="btn btn-primary">
            Quero a Análise de Portfólio e Abordagem <ArrowRight size={16} />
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

      {/* Virada */}
      <section className="relative overflow-hidden bg-ink section-padding">
        <Paddle className="motif motif-soft text-amarelo right-[8%] top-12 hidden w-20 rotate-6 lg:block" />
        <div className="container-site relative max-w-3xl">
          <Reveal>
            <p className="eyebrow mb-4">Antes da primeira mensagem</p>
            <h2 className="headline-section max-w-2xl">
              Ter portfólio não basta se você não sabe abordar a marca certa
            </h2>
          </Reveal>
          <Reveal delay={0.06}>
            <p className="text-body mt-6 text-lg">
              Muita criadora trava em dois pontos: o portfólio não mostra bem
              o que ela entrega, ou ela não sabe por onde começar a procurar
              e abordar marcas.{" "}
              <strong className="font-semibold text-foreground">
                Esses dois pontos têm método — não precisa reinventar.
              </strong>
            </p>
          </Reveal>
        </div>
      </section>

      {/* O que o portfólio precisa ter */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--ink)"
        />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Parte 1 · Portfólio</p>
            <h2 className="headline-section max-w-2xl">
              O que o seu portfólio precisa ter
            </h2>
            <p className="text-body mt-5 max-w-2xl">
              O portfólio abre portas: mostra o que você faz, como faz e o
              que entrega — mesmo sem marca famosa no currículo.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PORTFOLIO_TEM_QUE_TER.map((item, i) => (
              <Reveal key={item.t} delay={(i % 4) * 0.05}>
                <div className="card-surface flex h-full flex-col gap-2 p-5">
                  <Check size={16} className="shrink-0 text-floresta-deep" />
                  <p className="font-display text-sm">{item.t}</p>
                  <p className="text-body text-xs">{item.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Método MAPA */}
      <section className="relative overflow-hidden bg-roxo section-padding">
        <GrafismoDiamonds
          color="#ffffff"
          className="absolute inset-0 opacity-[0.04]"
        />
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4">Parte 2 · Abordagem</p>
            <h2 className="headline-section max-w-2xl">
              O Método MAPA: 4 passos pra abordar marcas
            </h2>
            <p className="text-body mt-5 max-w-2xl">
              As marcas estão cansadas de DM genérica e copiada. Ganha quem é
              intencional e personaliza cada abordagem.
            </p>
          </Reveal>
          <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {METODO_MAPA.map((m, i) => (
              <Reveal key={m.t} delay={i * 0.06}>
                <li className="card-surface flex h-full flex-col gap-3 p-6">
                  <span className="font-display text-3xl text-amarelo">
                    {m.letra}
                  </span>
                  <h3 className="font-display text-base">{m.t}</h3>
                  <p className="text-body text-sm">{m.d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Ferramentas inclusas */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--roxo)"
        />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">O que vem junto</p>
            <h2 className="headline-section max-w-2xl">
              Prontos pra usar, não só pra ler
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {FERRAMENTAS.map((f, i) => (
              <Reveal key={f} delay={i * 0.06}>
                <div className="card-surface flex h-full gap-3 p-6">
                  <Check size={18} className="mt-0.5 shrink-0 text-floresta-deep" />
                  <p className="text-body text-sm">{f}</p>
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
              <h2 className="headline-section text-2xl">R$ 197</h2>
              <p className="text-body text-sm">
                Valor e condições de pagamento aparecem no checkout, na
                próxima tela.
              </p>
              <a
                href={COMPRA_URL}
                className="btn btn-primary w-full justify-center"
              >
                Quero a Análise de Portfólio e Abordagem{" "}
                <ArrowRight size={16} />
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
        lead="Portfólio que mostra bem o seu trabalho e um método pra parar de travar na hora de abordar marca."
        ctaLabel="Quero a Análise de Portfólio e Abordagem"
        href={COMPRA_URL}
        waveColor="var(--roxo)"
        microcopy="O botão abre o checkout seguro da Hero Spark."
      />
    </>
  );
}
