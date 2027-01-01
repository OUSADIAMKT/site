import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { PageHero } from "@/components/sections/PageHero";
import { CtaFinal } from "@/components/sections/CtaFinal";
import { FaqList, FaqJsonLd, type FaqItem } from "@/components/sections/Faq";
import { ContentSlot } from "@/components/ui/MediaSlot";
import { GrafismoDiamonds, Paddle } from "@/components/ui/Motifs";
import { SITE, wa } from "@/lib/site";

export const metadata: Metadata = {
  title: "Social Media de Eventos | Curso híbrido de 4 meses · Escola Ousadia",
  description:
    "Curso híbrido de 4 meses, com encontros presenciais e online, começando em 18 de fevereiro de 2027. Aprenda a cobrir eventos do começo ao fim (captar, postar ao vivo, editar e entregar) e saia com portfólio e pacote pra vender. Pensado pra quem trabalha de carteira assinada e quer renda extra.",
  alternates: { canonical: `${SITE.url}/escola/social-media-de-eventos` },
};

/**
 * Landing do Social Media de Eventos, turma 2027, no molde de
 * `/escola/social-media-ousado`.
 *
 * Criada em 01/01/2027 a pedido do usuário: curso híbrido (momentos
 * presenciais e online), 4 meses, começando em 18/02/2027. Nos primeiros
 * meses, prática em eventos reais; nos últimos, mentoria e escala. Voltado a
 * jovens de carteira assinada (CLT).
 *
 * Ainda não informados pelo usuário (aparecem como "pendente" e as CTAs caem
 * no WhatsApp): quem conduz, dias e horários dos encontros, local, data de
 * término, vagas, investimento, garantia e certificado.
 */

/** Checkout do curso. Vazio = WhatsApp de atendimento. */
const INSCRICAO_LINK: string | null = null;

const NOME = "Social Media de Eventos";

const FASES = [
  {
    n: "1",
    quando: "Meses 1 e 2",
    t: "Na prática",
    d: "Coberturas de eventos de verdade, com a equipe da Ousadia do lado: você aprende fazendo, no evento.",
  },
  {
    n: "2",
    quando: "Meses 3 e 4",
    t: "Mentoria e escala",
    d: "Montar pacote, definir preço, fechar com quem produz evento e atender mais de um evento por mês.",
  },
];

const FORMATO = [
  { valor: "4", label: "meses de curso" },
  { valor: "2", label: "fases: prática e escala" },
  { valor: "18/02", label: "início da turma" },
  { valor: "Híbrido", label: "presencial e online" },
];

/** Os blocos de conteúdo do curso. */
const CONTEUDO = [
  { t: "Antes do evento", d: "Briefing com o cliente, roteiro de cobertura e equipamento mínimo." },
  { t: "Durante", d: "Captação no celular, stories em tempo real e os momentos que não podem faltar." },
  { t: "Depois", d: "Edição rápida, entrega em até 24 horas e relatório pro cliente." },
  { t: "Vender", d: "Proposta, preço por hora de cobertura e pacote mensal pra quem produz evento." },
  { t: "Escala", d: "Parceria com outros creators, agenda e atendimento de vários eventos." },
];

const PUBLICO = [
  {
    t: "Você trabalha de carteira assinada",
    d: "E quer uma renda extra que não brigue com o emprego: evento acontece à noite e no fim de semana.",
  },
  {
    t: "Você vive nas redes",
    d: "Sabe o que prende a atenção num story e num vídeo curto. Só falta isso virar trabalho pago.",
  },
  {
    t: "Você topa ir pro evento fazer",
    d: "Não é curso pra só assistir. Os primeiros meses são de cobertura de verdade, com gente de verdade.",
  },
];

const LEVA = [
  "Coberturas de evento no portfólio",
  "Um pacote de cobertura pronto pra vender",
  "Uma lista de produtores e espaços de evento pra oferecer o serviço",
];

/** Respostas em texto puro — as únicas que entram no JSON-LD. */
const FAQ_TEXTO = [
  {
    q: "Trabalho de carteira assinada. Dá pra fazer?",
    a: "Dá. O curso foi pensado pra isso: evento acontece à noite e no fim de semana.",
  },
  {
    q: "Quando começa e quanto tempo dura?",
    a: "A turma começa em 18 de fevereiro de 2027 e dura 4 meses, com encontros presenciais e online.",
  },
  {
    q: "Como funcionam os 4 meses?",
    a: "Nos dois primeiros meses você aprende na prática, cobrindo eventos de verdade. Nos dois últimos, tem mentoria pra montar pacote, definir preço e crescer.",
  },
  {
    q: "O curso garante que eu vou ganhar dinheiro?",
    a: "Não. O curso entrega método, prática e portfólio. A renda depende da sua execução.",
  },
];

const FAQ: FaqItem[] = [
  ...FAQ_TEXTO,
  {
    q: "Quais são os dias e horários dos encontros?",
    a: (
      <>
        <ContentSlot label="Dias, horários e local dos encontros presenciais e online, e data de término." />
        <p className="mt-3">Enquanto isso, chama a gente no WhatsApp.</p>
      </>
    ),
  },
  {
    q: "Quanto custa?",
    a: (
      <>
        <ContentSlot label="Investimento, forma de pagamento, vagas, garantia e certificado." />
        <p className="mt-3">Enquanto isso, chama a gente no WhatsApp.</p>
      </>
    ),
  },
];

export default function SocialMediaDeEventosPage() {
  const atendimento = wa("escola", NOME);
  const inscricaoHref = INSCRICAO_LINK ?? atendimento;

  const cursoJsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: NOME,
    description:
      "Curso híbrido de 4 meses para cobrir eventos nas redes sociais: captação no celular, stories em tempo real, edição, entrega e venda de pacotes de cobertura.",
    provider: {
      "@type": "Organization",
      name: "Ousadia Marketing",
      sameAs: "https://instagram.com/ousadiamkt",
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "Blended",
      startDate: "2027-02-18",
    },
    inLanguage: "pt-BR",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(cursoJsonLd) }}
      />
      <FaqJsonLd items={FAQ_TEXTO} />

      <PageHero
        eyebrow="Curso híbrido · 4 meses · presencial e online · início 18/02/2027"
        motif="river"
        title={
          <>
            Todo fim de semana tem evento na sua cidade.{" "}
            <span className="text-amarelo">Alguém vai ser pago pra cobrir.</span>
          </>
        }
        lead="Em 4 meses, você aprende a cobrir eventos do começo ao fim (captar, postar ao vivo, editar e entregar) e sai com portfólio e pacote pra vender. Nos primeiros meses, na prática, em evento de verdade. Nos últimos, mentoria pra crescer."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <a href={inscricaoHref} className="btn btn-primary">
            Quero minha vaga <ArrowRight size={16} />
          </a>
          <span className="font-mono text-xs text-cinza-ink">
            Início em 18 de fevereiro de 2027 · presencial e online
          </span>
        </div>
      </PageHero>

      {/* Problema */}
      <section className="relative overflow-hidden bg-ink section-padding">
        <Paddle className="motif motif-soft text-amarelo right-[8%] top-12 hidden w-20 rotate-6 lg:block" />
        <div className="container-site relative max-w-3xl">
          <Reveal>
            <p className="eyebrow mb-4">Evento sem cobertura some no dia seguinte</p>
            <h2 className="headline-section max-w-2xl">
              Quem organiza evento paga pra ele ser visto
            </h2>
          </Reveal>
          <Reveal delay={0.06}>
            <div className="text-body mt-8 space-y-5 text-lg">
              <p>
                Festa, show, casamento, feira, evento de empresa: quem organiza
                sabe que, sem conteúdo, o evento acaba quando a luz apaga. Por
                isso paga pra ter stories na hora, vídeo curto no outro dia e
                material pra divulgar a próxima edição.
              </p>
              <p>
                Você não precisa largar o emprego pra entrar nisso.{" "}
                <strong className="font-semibold text-foreground">
                  Evento acontece à noite e no fim de semana.
                </strong>
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* As 2 fases */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--ink)"
        />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Como funciona</p>
            <h2 className="headline-section max-w-2xl">
              4 meses em duas fases: primeiro a prática, depois a escala
            </h2>
            <p className="text-body mt-5 max-w-2xl">
              O curso é híbrido: tem encontros presenciais e online ao longo dos
              4 meses.
            </p>
          </Reveal>
          <ol className="mt-12 grid gap-6 sm:grid-cols-2">
            {FASES.map((f, i) => (
              <Reveal key={f.n} delay={i * 0.06}>
                <li className="card-surface flex h-full flex-col p-6">
                  <span className="font-display text-3xl text-amarelo">
                    0{f.n}
                  </span>
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-wide text-cinza-ink">
                    Fase {f.n} · {f.quando}
                  </p>
                  <h3 className="font-display text-lg mt-1">{f.t}</h3>
                  <p className="text-body mt-2 text-sm">{f.d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
          <ContentSlot
            className="mt-8 max-w-2xl"
            label="Dias, horários e local dos encontros presenciais e online, e data de término."
          />
        </div>
      </section>

      {/* Conteúdo */}
      <section className="relative overflow-hidden bg-roxo section-padding">
        <GrafismoDiamonds
          color="#ffffff"
          className="absolute inset-0 opacity-[0.04]"
        />
        <div className="container-site relative">
          <div className="grid gap-12 lg:grid-cols-[.9fr_1.1fr]">
            <Reveal>
              <p className="eyebrow mb-4">O conteúdo</p>
              <h2 className="headline-section">
                Do briefing à entrega,{" "}
                <span className="text-amarelo">e depois a venda</span>
              </h2>
              <p className="text-body mt-5 max-w-md">
                Você aprende a cobertura inteira de um evento e, depois, a
                transformar isso num serviço que se vende todo mês.
              </p>
              <dl className="mt-8 grid grid-cols-2 gap-4">
                {FORMATO.map((f) => (
                  <div key={f.label} className="card-surface p-4">
                    <dt className="sr-only">{f.label}</dt>
                    <dd className="font-display text-3xl leading-none text-amarelo">
                      {f.valor}
                    </dd>
                    <dd className="text-body mt-1.5 text-xs">{f.label}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
            <Reveal delay={0.06}>
              <ol className="card-surface divide-y divide-white/10 p-2">
                {CONTEUDO.map((c, i) => (
                  <li key={c.t} className="flex gap-5 px-4 py-4">
                    <span className="w-8 shrink-0 font-display text-xl text-amarelo">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-foreground">
                        {c.t}
                      </span>
                      <span className="text-body block text-sm">{c.d}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Quem conduz */}
      <section className="relative overflow-hidden bg-ink-void section-padding">
        <div className="container-site relative max-w-3xl">
          <Reveal>
            <p className="eyebrow mb-4">Quem conduz</p>
            <h2 className="headline-section max-w-xl">
              O time da <span className="text-amarelo">Ousadia Marketing</span>
            </h2>
            <p className="text-body mt-6">
              A Ousadia é a agência escola de marketing do Norte do Brasil: o
              que a gente ensina é o que faz todo dia com cliente de verdade.
            </p>
            <ContentSlot
              className="mt-6"
              label="Quem conduz a turma (mentora ou mentor), com foto."
            />
          </Reveal>
        </div>
      </section>

      {/* Para quem é */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--ink-void)"
        />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Público</p>
            <h2 className="headline-section">
              Pra quem tem emprego e quer renda extra com o celular na mão
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {PUBLICO.map((p, i) => (
              <Reveal key={p.t} delay={i * 0.06}>
                <div className="card-surface h-full p-7">
                  <h3 className="font-display text-lg">{p.t}</h3>
                  <p className="text-body mt-2 text-sm">{p.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* O que você leva */}
      <section className="relative overflow-hidden bg-ink section-padding">
        <div className="container-site relative">
          <div className="grid gap-12 lg:grid-cols-2">
            <Reveal>
              <p className="eyebrow mb-4">O que você leva</p>
              <h2 className="headline-section max-w-xl">
                No fim dos 4 meses,{" "}
                <span className="text-amarelo">um serviço pra vender</span>
              </h2>
              <p className="mt-6 max-w-md font-mono text-xs leading-relaxed text-cinza-ink">
                O curso promete método, prática e portfólio, não um valor de
                ganho. A renda depende da execução de cada aluno.
              </p>
            </Reveal>
            <Reveal delay={0.06}>
              <ul className="space-y-3">
                {LEVA.map((t) => (
                  <li key={t} className="card-surface flex items-start gap-3 p-4">
                    <span className="mt-0.5 text-amarelo" aria-hidden>
                      ✓
                    </span>
                    <span className="text-body text-[0.95rem]">{t}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Turma */}
      <section className="relative overflow-hidden bg-roxo section-padding">
        <GrafismoDiamonds
          color="#ffffff"
          className="absolute inset-0 opacity-[0.04]"
        />
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4 text-center">Turma 2027</p>
            <h2 className="headline-section mx-auto max-w-2xl text-center">
              Começa em{" "}
              <span className="text-amarelo">18 de fevereiro de 2027</span>
            </h2>
            <p className="text-body mx-auto mt-5 max-w-xl text-center">
              Quatro meses, com encontros presenciais e online.
            </p>
          </Reveal>
          <ContentSlot
            className="mx-auto mt-10 max-w-xl"
            label="Investimento, forma de pagamento, vagas, garantia e certificado."
          />
          <Reveal delay={0.12}>
            <div className="mt-10 flex flex-col items-center gap-3">
              <a href={inscricaoHref} className="btn btn-primary">
                Quero minha vaga <ArrowRight size={16} />
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--roxo)"
        />
        <div className="container-site relative section-padding max-w-3xl">
          <Reveal>
            <p className="eyebrow mb-4">Dúvidas</p>
            <h2 className="headline-section mb-10">Perguntas frequentes</h2>
          </Reveal>
          <FaqList items={FAQ} />
          <Reveal>
            <Link
              href="/escola"
              className="mt-10 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-floresta-deep hover:underline"
            >
              ← Ver todos os cursos da Escola
            </Link>
          </Reveal>
        </div>
      </section>

      <CtaFinal
        title={
          <>
            O próximo evento da cidade{" "}
            <span className="text-amarelo">pode ser seu primeiro cliente.</span>
          </>
        }
        lead="Quatro meses pra aprender a cobrir eventos e transformar isso num serviço que se vende."
        ctaLabel="Quero minha vaga"
        href={inscricaoHref}
        waveColor="var(--paper)"
      />
    </>
  );
}
