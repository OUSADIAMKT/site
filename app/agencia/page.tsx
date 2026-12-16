import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { PageHero } from "@/components/sections/PageHero";
import { CasesVitrine } from "@/components/sections/Cases";
import { PropostaForm } from "@/components/forms/PropostaForm";
import { Estagio } from "@/components/ui/Estagio";
import { GrafismoDiamonds, RiverLines } from "@/components/ui/Motifs";
import { PLATAFORMA_URL, waThascila } from "@/lib/site";
import { CONTRATAR_GENERICO, FRASE_OFERTAS, ofertasAgencia } from "@/lib/ofertas";

/**
 * /agencia da versão 5.0 (copy 5.0, seção 6; plano, Etapa 4).
 *
 * Parcial de propósito: as três ofertas (Squad Mensal, Origem, Cobertura)
 * só aparecem com nome quando `lib/ofertas.ts` tiver `publicada: true`, depois
 * de conferido o escopo (P1, docs/ofertas-levantamento.md). Até lá, a dobra
 * descreve o trabalho sem nome de pacote.
 *
 * O WhatsApp comercial continua indo para a Tháscila, como antes, até o CRM
 * com IA existir (D3).
 */

export const metadata: Metadata = {
  alternates: { canonical: "/agencia" },
  title: "Contratar creators da Amazônia | Agência OUSADIA",
  description:
    "Conteúdo, social media e campanhas com creators formados em Altamira (PA). Conteúdo mensal, gravação na cadeia produtiva para bionegócios e cobertura de eventos.",
};

const MSG_PROPOSTA =
  "Oi, Tháscila! Vim pelo site da OUSADIA e quero uma proposta de campanha com creators da Amazônia.";

const PROJETO = [
  { t: "Briefing.", d: "Entendemos o produto, a origem e quem compra." },
  { t: "Squad.", d: "Montamos a equipe com direção nossa e creators da trilha." },
  { t: "Produção.", d: "Gravação no território. Revisão da Ousadia antes de você ver." },
  {
    t: "Entrega.",
    d: "Material pronto, direitos definidos e o relatório do projeto: quantos creators participaram e quanto foi pago a eles.",
  },
];

export default function AgenciaPage() {
  const ofertas = ofertasAgencia();
  const cards = ofertas.length
    ? ofertas.map((o) => ({ t: o.nome, d: `${o.texto} ${o.paraQuem}`, principal: Boolean(o.principal) }))
    : CONTRATAR_GENERICO.map((c) => ({ ...c, principal: false }));

  return (
    <>
      <PageHero
        eyebrow="Agência OUSADIA"
        motif="river"
        video={{
          src: "/video/agencia-hero.mp4",
          poster: "/video/agencia-hero-poster.jpg",
          opacity: 0.6,
        }}
        title={
          <>
            Sua marca precisa de conteúdo. A Amazônia tem{" "}
            <span className="text-amarelo">quem sabe gravar</span>.
          </>
        }
        lead="Produzimos para marca, instituição, negócio local e cadeia da sociobiodiversidade. Direção criativa nossa, creators do território, revisão antes de chegar a você."
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <a href={waThascila(MSG_PROPOSTA)} className="btn btn-primary whitespace-nowrap">
            Pedir uma proposta <ArrowRight size={16} />
          </a>
          <Link href="/portfolio" className="btn btn-secondary whitespace-nowrap">
            Ver portfólio
          </Link>
        </div>
      </PageHero>

      {/* ============ O que entregamos (escuro) ============ */}
      <section className="relative overflow-hidden bg-ink section-padding">
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4">O que entregamos</p>
            <h2 className="headline-section max-w-3xl">
              {ofertas.length
                ? "Três formas de contratar. Uma delas é mensal."
                : "Quem grava conhece o rio, a feira e o sotaque. Isso aparece no vídeo."}
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {cards.map((c, i) => (
              <Reveal key={c.t} delay={i * 0.06}>
                <article className={`card-surface h-full p-7 ${c.principal ? "!border-amarelo" : ""}`}>
                  <h3 className="font-display text-xl">{c.t}</h3>
                  <p className="text-body mt-3 text-[0.95rem]">{c.d}</p>
                </article>
              </Reveal>
            ))}
          </div>
          {ofertas.length > 0 && (
            <Reveal delay={0.2}>
              <p className="mt-10 font-display text-xl">{FRASE_OFERTAS}</p>
            </Reveal>
          )}
        </div>
      </section>

      {/* ============ #contratar (claro) ============ */}
      <section id="contratar" className="fold-light relative scroll-mt-20 overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--ink)" />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Escolha o caminho</p>
            <h2 className="headline-section max-w-3xl">
              Com a gente na direção, ou direto com o creator.
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <Reveal>
              <article className="card-surface flex h-full flex-col p-7 !border-amarelo">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-2xl">Campanha gerenciada</h3>
                  <Estagio tipo="operacao" className="!text-[var(--floresta-deep)]" />
                </div>
                <p className="text-body mt-4">
                  A Ousadia monta briefing, equipe, revisão e entrega, conforme
                  contrato.
                </p>
                <p className="mt-3 text-sm font-semibold text-[#241044]">
                  Para quem precisa de direção e de um responsável pela entrega.
                </p>
                <div className="mt-auto pt-6">
                  <a href={waThascila(MSG_PROPOSTA)} className="btn btn-primary">
                    Pedir uma proposta <ArrowRight size={16} />
                  </a>
                </div>
              </article>
            </Reveal>
            <Reveal delay={0.08}>
              <article className="card-surface flex h-full flex-col p-7">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-2xl">Conexão direta</h3>
                  <Estagio tipo="teste" />
                </div>
                <p className="text-body mt-4">
                  A plataforma Creators da Amazônia te aproxima do talento.
                  Negociação e pagamento direto entre as partes. Em contratação
                  direta, a agência não responde pela entrega.
                </p>
                <p className="mt-3 text-sm font-semibold text-[#241044]">
                  Para quem quer testar contratar direto.
                </p>
                <div className="mt-auto pt-6">
                  <a
                    href={PLATAFORMA_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                  >
                    Acessar a plataforma em teste <ArrowRight size={16} />
                  </a>
                </div>
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ============ Como funciona um projeto (escuro) ============ */}
      <section className="relative overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--paper)" />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Como funciona um projeto</p>
            <h2 className="headline-section max-w-2xl">Do briefing ao relatório.</h2>
          </Reveal>
          <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PROJETO.map((p, i) => (
              <Reveal key={p.t} delay={i * 0.06}>
                <li className="card-surface h-full p-6">
                  <span className="font-display text-3xl text-amarelo">{i + 1}</span>
                  <h3 className="mt-2 font-display text-lg">{p.t}</h3>
                  <p className="text-body mt-2 text-sm">{p.d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ============ Sociobiodiversidade (roxo) ============ */}
      <section className="relative overflow-hidden bg-roxo-700">
        <div className="container-site relative section-padding grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <Reveal>
            <p className="eyebrow mb-4">Para negócios da sociobiodiversidade</p>
            <h2 className="headline-section">
              Conte a origem do seu produto sem perder a{" "}
              <span className="text-amarelo">origem</span>.
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="text-body">
              Cacau, açaí, óleos, artesanato: cadeia que vende procedência
              precisa mostrar processo e gente. A gente grava isso respeitando
              quem aparece, o que pode ser divulgado e o acordo com a comunidade.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a
                href={waThascila("Oi, Tháscila! Tenho um produto da sociobiodiversidade e quero conversar sobre uma campanha.")}
                className="btn btn-primary whitespace-nowrap"
              >
                Conversar sobre uma campanha <ArrowRight size={16} />
              </a>
              <Link href="/creators-da-amazonia#bioeconomia" className="btn btn-secondary whitespace-nowrap">
                Por que sociobiodiversidade
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ Portfólio (escuro profundo) ============ */}
      <section
        id="cases"
        className="relative overflow-hidden bg-ink-void section-padding scroll-mt-24"
      >
        <RiverLines className="motif motif-soft text-rio inset-x-0 top-1/2 h-32 w-full" />
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4">Portfólio</p>
            <h2 className="headline-section">Trabalhos entregues</h2>
          </Reveal>
          <div className="mt-10">
            <CasesVitrine
              frente="agencia"
              slotLabel={(i) => `Case de marca ${i}: logo, desafio e resultado.`}
            />
          </div>
        </div>
      </section>

      {/* ============ Proposta (roxo) ============ */}
      <section className="relative overflow-hidden bg-roxo-700">
        <GrafismoDiamonds color="#ffffff" className="absolute inset-0 opacity-[0.04]" />
        <div className="container-site relative section-padding max-w-2xl">
          <Reveal>
            <p className="eyebrow mb-4">Proposta</p>
            <h2 className="headline-section">
              Peça uma <span className="text-amarelo">proposta</span>
            </h2>
            <p className="text-body mt-5">
              Prefere ir direto?{" "}
              <a href={waThascila(MSG_PROPOSTA)} className="text-amarelo underline underline-offset-4">
                Chama no WhatsApp
              </a>
              . Ou deixa os dados que a gente prepara a conversa:
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="mt-10">
              <PropostaForm />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
