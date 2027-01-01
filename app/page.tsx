import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { FaqList, FaqJsonLd } from "@/components/sections/Faq";
import { Depoimentos } from "@/components/sections/Depoimentos";
import { MatchComunidade } from "@/components/sections/MatchComunidade";
import { BlogHome } from "@/components/sections/BlogHome";
import { Estagio, type EstagioTipo } from "@/components/ui/Estagio";
import { Leaf, Paddle, Canoe } from "@/components/ui/Motifs";
import { KeneField, KeneRule, KeneStrip } from "@/components/ui/graphics/Kene";
import { getCurso, wa } from "@/lib/site";
import { FONTE_REGISTRO, numerosLiberados } from "@/lib/numeros";
import { CONTRATAR_GENERICO, FRASE_OFERTAS, ofertasAgencia } from "@/lib/ofertas";

/**
 * Home da versão 5.0 (docs/copy-site-5-0-ousadia.md, seção 4; plano em
 * docs/plano-site-5-0.md, Etapa 3). Fala primeiro com quem contrata, depois
 * com quem financia e com quem quer aprender.
 *
 * Provisório até as pendências: a dobra 5 mostra as ofertas nomeadas só
 * quando `lib/ofertas.ts` tiver `publicada: true` (P1); a dobra 9 fica só com
 * os depoimentos em vídeo até haver case com creator remunerado (P5).
 */

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: "OUSADIA · Creators da Amazônia | Conteúdo feito por quem vive aqui",
  description:
    "Agência-escola de Altamira (PA). Formamos jovens amazônidas em UGC, social media e IA e colocamos os melhores em campanhas para marcas, bionegócios e instituições. 200+ formados, 80+ marcas atendidas.",
};

/**
 * Marcas atendidas. Os arquivos em `public/marcas-atendidas/` já são brancos
 * monocromáticos, recortados e com a mesma altura (160px). A Biorama, só
 * letreiro e muito larga, aparece com ~68% da altura.
 * Copy 5.0 (P9): logo e nome de cliente só com autorização escrita.
 */
const MARCAS = [
  { src: "sicredi", nome: "Sicredi", w: 643 },
  { src: "certi", nome: "Fundação CERTI", w: 426 },
  { src: "biorama", nome: "Biorama", w: 1105, menor: true },
  { src: "jornada-amazonia", nome: "Jornada Amazônia", w: 721 },
  { src: "world-creativity-day", nome: "World Creativity Day 2024", w: 417 },
  { src: "bere-xikrin", nome: "Associação Indígena Berê Xikrin", w: 373 },
  { src: "creax", nome: "CREAX — Centro Regional de Educação Ambiental do Xingu", w: 571 },
  { src: "sindicato-produtores-rurais-altamira", nome: "Siralta — Sindicato dos Produtores Rurais de Altamira", w: 470 },
  { src: "gem-tv-pa", nome: "Gem TV Pará", w: 426 },
  { src: "rio-xingu-pousada-lodge", nome: "Rio Xingu Pousada · Lodge", w: 836 },
  { src: "viver-de-amazonia", nome: "Viver de Amazônia", w: 527 },
];

const PROBLEMAS = [
  {
    t: "O produto sai sem a história.",
    d: "Açaí, cacau, óleo, artesanato: saem daqui sem a cara de quem fez. Sem história, viram commodity e brigam por preço.",
  },
  {
    t: "O talento não chega à renda.",
    d: "O jovem tem celular, repertório e vontade. Não tem portfólio, método, nem quem pague o primeiro trabalho.",
  },
  {
    t: "A agência de fora grava de fora.",
    d: "Desloca equipe, filma em três dias e vai embora. Sai bonito e não convence quem conhece a região.",
  },
];

const CICLO: { n: string; t: string; estagio: EstagioTipo; d: string }[] = [
  {
    n: "01",
    t: "Formar",
    estagio: "operacao",
    d: "Trilhas práticas de UGC, social media e IA aplicada, com soft skills no mesmo nível da técnica. Presencial em Altamira, online para o Norte.",
  },
  {
    n: "02",
    t: "Provar",
    estagio: "operacao",
    d: "Os melhores entram em squads da agência e gravam campanha de verdade, com briefing, revisão e prazo. É aí que o portfólio nasce.",
  },
  {
    n: "03",
    t: "Conectar",
    estagio: "teste",
    d: "O creator ganha perfil na plataforma Creators da Amazônia e passa a ser contratado direto. A conexão já acontece nos grupos de WhatsApp, e a plataforma web está em teste.",
  },
];

const TRILHAS = ["ugc-creator", "social-media-ousado", "ia-para-iniciantes", "social-media-de-eventos"];

const NAO_FAZEMOS = [
  {
    t: "A plataforma não processa pagamento.",
    d: "Negociação e dinheiro passam fora dela. A taxa sobre o job é nosso próximo teste, não um recurso que existe.",
  },
  {
    t: "O Selo Creators não existe ainda.",
    d: "Hoje dizemos “formado” e “acompanhado”. Banca avaliadora é plano, não realidade.",
  },
  {
    t: "O painel público de renda está em construção.",
    d: "O registro existe, em planilha, mantido à mão.",
  },
  {
    t: "A gente não garante trabalho depois do curso.",
    d: "Contratação depende de qualidade, disponibilidade e demanda.",
  },
  {
    t: "Não medimos impacto ambiental.",
    d: "Nossa contribuição para a floresta é indireta: ajudar o bionegócio a vender. Não vamos chamar isso de conservação.",
  },
];

/** Perguntas 1, 2, 3 e 9 de /creators-da-amazonia (copy 5.0). */
const FAQ_TXT = [
  {
    q: "A OUSADIA é agência, escola ou startup?",
    a: "As três coisas, e é isso que faz funcionar. A escola forma o creator. A agência coloca ele em campanha paga e responde pela entrega. A plataforma é o produto que estamos validando para que ele seja contratado sem passar por nós.",
  },
  {
    q: "A plataforma já funciona?",
    a: "Sim, de ponta a ponta: cadastro, perfil, busca e match. Está em fase de teste e começando a receber as primeiras oportunidades das empresas. O pagamento é combinado direto entre as partes, fora dela.",
  },
  {
    q: "Posso contratar direto ou preciso passar pela agência?",
    a: "Pode direto: busca o perfil na plataforma e combina com o creator. Para projeto com direção, roteiro, squad e revisão, fala com a gente. Em contratação direta, a agência não responde pela entrega.",
  },
  {
    q: "Vocês garantem trabalho depois do curso?",
    a: "Não. A trilha prepara, a comunidade e a plataforma aproximam. Contratação depende de qualidade, disponibilidade e demanda.",
  },
];

export default function HomePage() {
  const numeros = numerosLiberados([
    "formados-2-anos",
    "marcas-atendidas",
    "trilha-ugc-ativos",
    "impactados-desde-2020",
  ]);
  const ofertas = ofertasAgencia();
  const trilhas = TRILHAS.map((s) => getCurso(s)).filter(
    (c): c is NonNullable<ReturnType<typeof getCurso>> => Boolean(c),
  );
  const cardsContratar = ofertas.length
    ? ofertas.map((o) => ({ t: o.nome, d: o.texto, principal: Boolean(o.principal) }))
    : CONTRATAR_GENERICO.map((c) => ({ ...c, principal: false }));

  return (
    <>
      <FaqJsonLd items={FAQ_TXT} />

      {/* ============ 1 · HERO (escuro) ============ */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-lines opacity-60" aria-hidden />
        <div className="absolute -top-32 right-0 h-96 w-96 rounded-full bg-amarelo/20 blur-[120px]" aria-hidden />
        <div className="absolute top-40 -left-20 h-96 w-96 rounded-full bg-rio/20 blur-[120px]" aria-hidden />
        <Leaf className="motif motif-soft text-floresta -right-10 top-10 w-72 rotate-12" />
        <Paddle className="motif motif-soft text-amarelo left-[4%] bottom-8 w-20 -rotate-12 hidden xl:block" />
        <div className="container-site relative z-10 section-padding grid gap-10 lg:grid-cols-[0.95fr_1.2fr] lg:items-center lg:gap-14">
          <div>
            <Reveal>
              <p className="eyebrow mb-5">
                Agência-escola de creators da Amazônia · Altamira, PA
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <h1
                className="headline-hero max-w-2xl"
                style={{ fontSize: "clamp(1.95rem, 3.9vw, 3.4rem)" }}
              >
                Conteúdo gravado por quem vive onde o seu{" "}
                <span className="text-amarelo">produto nasce</span>.
              </h1>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="text-body mt-6 max-w-xl">
                A OUSADIA forma jovens amazônidas em UGC, social media e IA, e
                coloca os melhores em campanhas pagas para marcas, bionegócios e
                instituições. Mais de 200 formados em dois anos. Mais de 80
                marcas atendidas.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href="/agencia#contratar" className="btn btn-primary whitespace-nowrap">
                  Contratar creators <ArrowRight size={16} />
                </Link>
                <Link href="/escola" className="btn btn-secondary whitespace-nowrap">
                  Quero me formar
                </Link>
              </div>
              <p className="mt-4 font-mono text-xs text-cinza-ink">
                Atendimento humano, pelo WhatsApp.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.2}>
            <figure className="relative">
              <div
                className="absolute -inset-3 -z-10 translate-x-4 translate-y-4 rounded-3xl border-2 border-amarelo/60"
                aria-hidden
              />
              <div className="glow-amarelo relative overflow-hidden rounded-2xl">
                <Image
                  src="/equipe/equipe-trio-notebook.webp"
                  alt="Tháscila, Jackson e Juh, da equipe da Ousadia, de camisa preta com a marca, em estúdio"
                  width={1600}
                  height={1066}
                  priority
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="h-auto w-full"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent"
                  aria-hidden
                />
                <figcaption className="absolute bottom-3 left-4 right-4 font-mono text-[0.7rem] uppercase tracking-widest text-white/90">
                  Tháscila, Jackson e Juh · Altamira, PA
                </figcaption>
              </div>
            </figure>
          </Reveal>
        </div>
        <KeneStrip motif="iso" height={22} className="text-amarelo opacity-80" />
      </section>

      {/* ============ 2 · PROVA (roxo) ============ */}
      <section className="relative overflow-hidden bg-roxo">
        <KeneField motif="yapa" scale={92} opacity={0.045} className="text-white" />
        <div className="container-site relative section-padding !py-14">
          <Reveal>
            <h2 className="font-display text-2xl leading-snug sm:text-3xl">
              Não é promessa.{" "}
              <span className="text-amarelo">É o que já aconteceu.</span>
            </h2>
          </Reveal>
          <KeneRule motif="pushu" height={12} opacity={0.28} className="mt-8 max-w-sm text-amarelo" />
          <dl className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
            {numeros.map((s, i) => (
              <Reveal key={s.id} delay={i * 0.06}>
                <div>
                  <dt className="font-display text-4xl font-bold text-amarelo">{s.valor}</dt>
                  <dd className="mt-1 text-sm leading-snug text-cinza-ink">{s.rotulo}</dd>
                </div>
              </Reveal>
            ))}
          </dl>
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-3xl font-mono text-[0.68rem] leading-relaxed text-cinza-ink">
              {FONTE_REGISTRO} Formação, atendimento e pessoas impactadas são da
              agência-escola; o número de creators ativos é da trilha de UGC.
              Não se somam.{" "}
              <Link href="/impacto" className="text-amarelo underline-offset-4 hover:underline">
                Como medimos
              </Link>
            </p>
          </Reveal>
          <Reveal delay={0.12}>
            <div className="mt-12 border-t border-white/10 pt-10">
              <p className="font-mono text-xs uppercase tracking-widest text-cinza-ink">
                Marcas e projetos que já confiaram na Ousadia
              </p>
              <ul className="mt-8 flex flex-wrap items-center gap-x-12 gap-y-9">
                {MARCAS.map((m) => (
                  <li key={m.src}>
                    <Image
                      src={`/marcas-atendidas/${m.src}.webp`}
                      alt={m.nome}
                      title={m.nome}
                      width={m.w}
                      height={160}
                      className={`w-auto opacity-75 transition-opacity hover:opacity-100 ${
                        m.menor ? "h-[1.53rem] sm:h-[1.7rem]" : "h-9 sm:h-10"
                      }`}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ 3 · O PROBLEMA (claro) ============ */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--roxo)" />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Por que a gente existe</p>
            <h2 className="headline-section max-w-3xl">
              A Amazônia tem produto, tem talento e tem história. O que falta é a{" "}
              <span className="text-[var(--floresta-deep)]">ponte</span>.
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PROBLEMAS.map((p, i) => (
              <Reveal key={p.t} delay={i * 0.06}>
                <article className="card-surface h-full p-6">
                  <h3 className="font-display text-xl">{p.t}</h3>
                  <p className="text-body mt-3 text-sm">{p.d}</p>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.2}>
            <p className="mt-10 max-w-3xl font-display text-xl">
              Nosso foco é renda para quem cria. A valorização das cadeias da
              floresta é o que a gente quer construir junto com os negócios que
              atende.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ BLOG (vitrine, 3ª dobra) ============ */}
      <BlogHome />

      {/* ============ 4 · O CICLO (escuro) ============ */}
      <section className="relative overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--ink)" />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Como funciona</p>
            <h2 className="headline-section max-w-3xl">
              Formamos. Provamos. <span className="text-amarelo">Conectamos.</span>
            </h2>
          </Reveal>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {CICLO.map((c, i) => (
              <Reveal key={c.n} delay={i * 0.07}>
                <li className="card-surface h-full p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display text-3xl text-amarelo">{c.n}</span>
                    <Estagio tipo={c.estagio} />
                  </div>
                  <h3 className="mt-3 font-display text-2xl">{c.t}</h3>
                  <p className="text-body mt-2 text-sm">{c.d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
          <Reveal delay={0.2}>
            <div className="mt-10 flex flex-col gap-5 border-t border-white/10 pt-8 md:flex-row md:items-center md:justify-between">
              <p className="font-display text-xl">
                Cada campanha vira portfólio. Cada portfólio abre o próximo job.
              </p>
              <Link
                href="/creators-da-amazonia"
                className="inline-flex shrink-0 items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-amarelo transition-transform hover:translate-x-1"
              >
                Como o negócio funciona <ArrowRight size={14} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ 5 · PARA QUEM CONTRATA (claro) ============ */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--ink)" />
        <div className="container-site relative section-padding">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.1fr] lg:items-center lg:gap-14">
            <Reveal>
              <p className="eyebrow mb-4">Para marcas, bionegócios e instituições</p>
              <h2 className="headline-section max-w-3xl">
                {ofertas.length
                  ? "Três formas de contratar. Uma delas é mensal."
                  : "Quem grava conhece o rio, a feira e o sotaque. Isso aparece no vídeo."}
              </h2>
            </Reveal>
            <Reveal delay={0.08}>
              <figure className="relative isolate">
                <div
                  className="absolute -inset-3 -z-10 translate-x-4 translate-y-4 rounded-3xl border-2 border-amarelo"
                  aria-hidden
                />
                <div className="relative overflow-hidden rounded-2xl shadow-[0_24px_60px_rgba(26,11,46,0.35)]">
                  <Image
                    src="/home/drone-volta-grande.webp"
                    alt="Vista aérea, feita por drone, da floresta amazônica com um rio ao fundo, na região da Volta Grande do Xingu"
                    width={1600}
                    height={902}
                    sizes="(min-width: 1024px) 55vw, 100vw"
                    className="h-auto w-full"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent"
                    aria-hidden
                  />
                  <figcaption className="absolute bottom-3 left-4 right-4 font-mono text-[0.7rem] uppercase tracking-widest text-white/90">
                    Volta Grande do Xingu · registro de drone da Ousadia
                  </figcaption>
                </div>
              </figure>
            </Reveal>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {cardsContratar.map((c, i) => (
              <Reveal key={c.t} delay={i * 0.06}>
                <article
                  className={`card-surface h-full p-6 ${c.principal ? "!border-amarelo" : ""}`}
                >
                  <h3 className="font-display text-xl">{c.t}</h3>
                  <p className="text-body mt-3 text-sm">{c.d}</p>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.2}>
            <div className="mt-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              {ofertas.length > 0 && (
                <p className="font-display text-xl">{FRASE_OFERTAS}</p>
              )}
              <a href={wa("campanha")} className="btn btn-primary whitespace-nowrap">
                Pedir uma proposta <ArrowRight size={16} />
              </a>
              <Link
                href="/portfolio"
                className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--floresta-deep)] transition-transform hover:translate-x-1"
              >
                Ver trabalhos entregues <ArrowRight size={14} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ 6 · A PLATAFORMA (escuro) ============ */}
      <MatchComunidade
        eyebrow="Creators da Amazônia · MVP em teste"
        titulo={
          <>
            A vitrine de quem a gente <span className="text-floresta">formou</span>.
          </>
        }
        intro={
          <>
            <p>
              A contratação começou em três grupos de WhatsApp, um por trilha.
              O de UGC é o mais movimentado: empresa chega, manda briefing,
              fecha com o creator. Dez jovens já receberam por trabalho assim.
            </p>
            <p>
              A plataforma web organiza isso: perfil, portfólio, busca e match.
              Ela já funciona de ponta a ponta e começa agora a receber as
              primeiras oportunidades das empresas.
            </p>
          </>
        }
        aviso={
          <>
            Fase de teste:{" "}
            <strong>o pagamento é combinado direto entre as partes, fora da plataforma.</strong>
          </>
        }
      />

      {/* ============ 7 · PARA QUEM FINANCIA (roxo) ============ */}
      <section className="relative overflow-hidden bg-roxo-700">
        <div className="container-site relative section-padding grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
          <Reveal>
            <p className="eyebrow mb-4">Para institutos, fundações e marcas</p>
            <h2 className="headline-section">
              Patrocine uma turma. Receba a conta da{" "}
              <span className="text-amarelo">renda que ela gerou</span>.
            </h2>
            <p className="text-body mt-6 max-w-xl">
              Sua organização financia a formação de jovens de um município da
              Amazônia. A gente forma, coloca em campanha e registra: quantos
              concluíram, quantos fecharam job, quanto entrou no bolso de cada
              um, em qual cidade.
            </p>
            <a href={wa("patrocinio")} className="btn btn-primary mt-7">
              Conversar sobre uma turma <ArrowRight size={16} />
            </a>
          </Reveal>
          <Reveal delay={0.08}>
            <figure className="relative isolate">
              <div
                className="absolute -inset-3 -z-10 translate-x-4 translate-y-4 rounded-3xl border-2 border-amarelo/60"
                aria-hidden
              />
              <div className="relative overflow-hidden rounded-2xl">
                <Image
                  src="/sobre/comunidade-lancamento-2026.webp"
                  alt="Selfie do Jackson com dezenas de creators e empreendedores no lançamento da Comunidade Creators da Amazônia, em fevereiro de 2026"
                  width={908}
                  height={1191}
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="aspect-[4/3] w-full object-cover object-bottom"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent"
                  aria-hidden
                />
                <figcaption className="absolute bottom-3 left-4 right-4 font-mono text-[0.7rem] uppercase tracking-widest text-white/90">
                  Lançamento da Comunidade · Altamira, fev/2026
                </figcaption>
              </div>
            </figure>
          </Reveal>
        </div>
      </section>

      {/* ============ 8 · PARA QUEM QUER APRENDER (escuro) ============ */}
      <section className="relative overflow-hidden">
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Para jovens da Amazônia</p>
            <h2 className="headline-section max-w-3xl">
              Do zero ao primeiro <span className="text-amarelo">trabalho pago</span>.
            </h2>
            <p className="text-body mt-6 max-w-2xl">
              Você aprende UGC, social media e IA na prática, monta portfólio com
              briefing real e entra na vitrine da plataforma. A gente não promete
              fama nem emprego: promete método, chão e a chance da primeira
              vitória.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {trilhas.map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.05}>
                <Link
                  href={`/escola/${c.slug}`}
                  className="card-surface group flex h-full flex-col p-6 transition-colors hover:border-amarelo/50"
                >
                  <span className="text-3xl" aria-hidden>{c.emoji}</span>
                  <h3 className="mt-3 font-display text-xl">{c.nome}</h3>
                  <p className="text-body mt-2 flex-1 text-sm">{c.promessa}</p>
                  <span className="mt-5 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-amarelo transition-transform group-hover:translate-x-1">
                    Ver a trilha <ArrowRight size={14} />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.2}>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/escola" className="btn btn-primary whitespace-nowrap">
                Ver as trilhas <ArrowRight size={16} />
              </Link>
              <Link href="/diagnostico" className="btn btn-secondary whitespace-nowrap">
                Não sei por onde começar
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ 9 · PROVA HUMANA (claro) ============ */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--ink)" />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Prova humana</p>
            <h2 className="headline-section">Quem passou pela trilha está trabalhando.</h2>
          </Reveal>
          <div className="mt-12">
            <Depoimentos />
          </div>
        </div>
      </section>

      {/* ============ 10 · O QUE AINDA NÃO FAZEMOS (escuro profundo) ============ */}
      <section className="relative overflow-hidden bg-ink-void section-padding">
        <KeneField motif="shahuu" scale={104} opacity={0.04} className="text-white" />
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4">O que a gente ainda não faz</p>
            <h2 className="headline-section max-w-3xl">
              A parte que <span className="text-amarelo">ninguém põe no site</span>.
            </h2>
          </Reveal>
          <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {NAO_FAZEMOS.map((n, i) => (
              <Reveal key={n.t} delay={i * 0.05}>
                <li className="card-surface h-full p-6">
                  <h3 className="font-display text-lg">{n.t}</h3>
                  <p className="text-body mt-2 text-sm">{n.d}</p>
                </li>
              </Reveal>
            ))}
          </ul>
          <Reveal delay={0.25}>
            <p className="mt-10 font-display text-xl">
              Se a gente mentisse aqui, mentiria no briefing também.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ FAQ curto (claro) ============ */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--ink-void)" />
        <div className="container-site relative section-padding max-w-3xl">
          <Reveal>
            <p className="eyebrow mb-4">Dúvidas</p>
            <h2 className="headline-section mb-10">As perguntas que chegam primeiro.</h2>
          </Reveal>
          <FaqList items={FAQ_TXT} />
          <Link
            href="/creators-da-amazonia#perguntas"
            className="mt-8 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--floresta-deep)] transition-transform hover:translate-x-1"
          >
            Ver todas as perguntas <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {/* ============ 11 · CTA FINAL (roxo profundo) ============ */}
      <section className="relative overflow-hidden bg-roxo-700">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--paper)" />
        <Canoe className="motif motif-soft text-amarelo left-1/2 bottom-6 w-80 -translate-x-1/2" />
        <div className="container-site relative section-padding text-center">
          <div
            className="absolute left-1/2 top-4 h-72 w-72 -translate-x-1/2 rounded-full bg-amarelo/20 blur-[120px]"
            aria-hidden
          />
          <Reveal>
            <h2 className="headline-section relative mx-auto max-w-3xl">
              A próxima história da Amazônia vai ser gravada por{" "}
              <span className="text-amarelo">quem vive nela</span>.
            </h2>
            <div className="relative mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/agencia#contratar" className="btn btn-primary whitespace-nowrap">
                Contratar creators <ArrowRight size={16} />
              </Link>
              <Link href="/escola" className="btn btn-secondary whitespace-nowrap">
                Quero me formar
              </Link>
              <a href={wa("patrocinio")} className="btn btn-secondary whitespace-nowrap">
                Patrocinar uma turma
              </a>
            </div>
            <p className="relative mt-6 font-mono text-xs text-cinza-ink">
              OUSADIA · Por um marketing maior.
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
