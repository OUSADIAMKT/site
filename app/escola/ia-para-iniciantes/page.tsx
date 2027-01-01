import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Lock,
  MessageCircle,
  Target,
  Zap,
} from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { CtaFinal } from "@/components/sections/CtaFinal";
import { FaqList, FaqJsonLd, type FaqItem } from "@/components/sections/Faq";
import { ContentSlot } from "@/components/ui/MediaSlot";
import { GrafismoDiamonds } from "@/components/ui/Motifs";
import { SITE, wa } from "@/lib/site";

export const metadata: Metadata = {
  title:
    "Primeiros Passos de IA para Empreendedores | A IA como consultora do seu negócio · Escola Ousadia",
  description:
    "Curso de IA para quem tem negócio, com Jackson Satoyiro: o básico do ChatGPT, do Claude, do Gemini e do Muse, da Meta, o diagnóstico do seu negócio feito com a IA e a IA encaixada no seu dia a dia. 10 horas: sábado 30 e domingo 31 de janeiro de 2027, das 9h ao meio-dia, presencial, mais 4 horas online. Tudo no celular, com ferramentas gratuitas.",
  alternates: { canonical: `${SITE.url}/escola/ia-para-iniciantes` },
};

/**
 * Landing do curso "Primeiros Passos de IA para Empreendedores".
 *
 * Refeita em 01/01/2027 a pedido do usuário:
 * - Visual do tema neon da Oficina Destrave, com o verde trocado por azul
 *   (`layout.tsx` + `[data-tema="neon-azul"]` em globals.css).
 * - Hero com outra foto do Jackson (`/equipe/jackson-celular.webp`).
 * - Promessa nova: a IA como consultora. Diagnóstico do negócio, o básico
 *   das quatro IAs (ChatGPT, Claude, Gemini e Muse, da Meta) e a IA no dia a
 *   dia. O usuário pediu que a promessa NÃO seja criação de conteúdo ("não
 *   posso prometer o que ainda não faço pra mim").
 * - Estrutura do "Mapa da imersão de IA, versão 2.0" (canal turma-janeiro):
 *   encontro 0 online de preparação, sábado consultor, domingo dia a dia,
 *   dois encontros online, três aplicações revisadas e uma rotina de uso.
 *
 * O endereço continua o mesmo porque o Diagnóstico de IA leva pra cá
 * (`lib/diagnostico-ia.ts`, inclusive a âncora `#modulos`).
 *
 * Logos das IAs: `public/ia-empreendedores/logos`, do pacote
 * `@lobehub/icons-static-svg` (MIT). Marcas dos respectivos donos, usadas só
 * pra dizer quais ferramentas o curso ensina.
 *
 * Ainda não informados pelo usuário (aparecem como "pendente" e as CTAs caem
 * no WhatsApp): datas dos encontros online, local, vagas, investimento,
 * certificado e canal de suporte.
 */

/** Checkout do curso. Vazio = WhatsApp de atendimento. */
const INSCRICAO_LINK: string | null = null;

const NOME = "Primeiros Passos de IA para Empreendedores";

/** As quatro IAs que o curso ensina no básico. */
const IAS = [
  { nome: "ChatGPT", de: "OpenAI", logo: "/ia-empreendedores/logos/chatgpt.svg" },
  { nome: "Claude", de: "Anthropic", logo: "/ia-empreendedores/logos/claude.svg" },
  { nome: "Gemini", de: "Google", logo: "/ia-empreendedores/logos/gemini.svg" },
  { nome: "Muse", de: "Meta AI", logo: "/ia-empreendedores/logos/muse.svg" },
];

/** Espelho da dor, na voz de quem tem negócio. */
const DORES = [
  "Já abriu o ChatGPT, perguntou qualquer coisa, recebeu uma resposta genérica e fechou.",
  "Decide tudo sozinho(a), no feeling, sem ter com quem pensar o negócio.",
  "Responde o mesmo orçamento e as mesmas dúvidas no WhatsApp todo santo dia.",
  "Sabe que tem ChatGPT, Claude, Gemini, IA no WhatsApp… e não sabe qual usar pra quê.",
  "Tem medo de colar dado de cliente na IA e dar problema.",
];

/** O que muda: antes e depois, no negócio. */
const ANTES_DEPOIS = [
  {
    antes: "Usa a IA pra perguntas soltas.",
    depois: "A IA conhece o seu negócio e responde como quem está dentro dele.",
  },
  {
    antes: "Decide no feeling onde colocar o seu tempo.",
    depois: "Tem um diagnóstico e o problema que vale resolver primeiro.",
  },
  {
    antes: "Responde tudo à mão, do zero, toda vez.",
    depois: "Tem respostas e modelo de orçamento revisados, no jeito do seu negócio.",
  },
  {
    antes: "Uma tarefa da semana vive no improviso.",
    depois: "Essa tarefa tem passo a passo, e a IA faz a parte chata.",
  },
  {
    antes: "Não sabe o que pode colar na IA.",
    depois: "Segue um checklist simples de uso seguro.",
  },
];

/** Os três papéis da IA no curso. */
const PAPEIS = [
  {
    Icon: Zap,
    t: "O básico das quatro IAs",
    d: "ChatGPT, Claude, Gemini e Muse: o que cada uma faz melhor, como pedir com o Método RECEITA e o que nunca colar nelas.",
  },
  {
    Icon: Target,
    t: "A IA como consultora",
    d: "Ela entrevista você, monta o documento-base do negócio, faz o diagnóstico e ajuda a escolher o problema que vale resolver primeiro.",
  },
  {
    Icon: MessageCircle,
    t: "A IA no dia a dia",
    d: "Atendimento, orçamento e a tarefa que se repete toda semana, com passo a passo e revisão antes de chegar no cliente.",
  },
];

/** O caminho do curso (âncora #modulos). */
const ETAPAS: {
  n: string;
  quando: string;
  t: string;
  sub: string;
  temas: string[];
  sai: string;
}[] = [
  {
    n: "00",
    quando: "Online · 1h · antes do sábado",
    t: "Preparação",
    sub: "Chegar no sábado com tudo funcionando.",
    temas: [
      "Diagnóstico de entrada: o seu negócio e a sua maior dificuldade hoje",
      "Contas criadas e aplicativos no celular",
      "Tarefa de casa: trazer um exemplo real do seu negócio, sem dados pessoais",
    ],
    sai: "Acesso funcionando e o seu ponto de partida",
  },
  {
    n: "01",
    quando: "Presencial · sábado 30/01 · 9h ao meio-dia",
    t: "O básico e a IA como consultora",
    sub: "Aprender a usar e colocar a IA pra pensar o negócio com você.",
    temas: [
      "O que é IA, onde ela erra e o que nunca colar nela",
      "ChatGPT, Claude, Gemini e Muse: qual usar pra quê, no plano gratuito",
      "Método RECEITA: pedidos que funcionam de primeira",
      "A IA entrevista você e monta o documento-base do seu negócio",
      "Diagnóstico: forças, fraquezas e a IA como advogada do diabo",
      "A escolha do problema que vale resolver primeiro",
    ],
    sai: "Documento-base, diagnóstico e plano de 30 dias em uma página",
  },
  {
    n: "02",
    quando: "Presencial · domingo 31/01 · 9h ao meio-dia",
    t: "A IA no seu dia a dia",
    sub: "Tirar do improviso o que se repete toda semana.",
    temas: [
      "Medir quanto tempo a tarefa escolhida leva hoje, feita à mão",
      "Atendimento: respostas pro que o cliente mais pergunta no WhatsApp",
      "Orçamento e proposta a partir do documento-base",
      "Revisão em dupla com o checklist: fatos, preços e promessas",
    ],
    sai: "Aplicações no atendimento e na organização, revisadas",
  },
  {
    n: "03",
    quando: "Online · 3h em 2 encontros",
    t: "A IA que fica com você",
    sub: "Montar o assistente e a rotina pra seguir sozinho(a).",
    temas: [
      "Assistente do negócio carregado com o documento-base e testado com perguntas reais",
      "Uma automação simples, como um formulário que cai numa planilha",
      "O Jackson revisa uma aplicação sua e devolve comentários",
      "Rotina de uso: quando usar, quem revisa e onde guardar",
    ],
    sai: "Assistente funcionando e rotina de uso escrita",
  },
];

/** O Método RECEITA. */
const RECEITA = [
  { l: "R", t: "Responsável", d: "Quem a IA deve ser?" },
  { l: "E", t: "Entorno", d: "Qual é a situação?" },
  { l: "C", t: "Comando", d: "O que exatamente fazer?" },
  { l: "E", t: "Expectativa", d: "Pra que serve o resultado?" },
  { l: "I", t: "Instruções de limite", d: "O que evitar ou respeitar?" },
  { l: "T", t: "Tipo de resposta", d: "Como a resposta deve vir?" },
  { l: "A", t: "Amostra", d: "Tem um exemplo do que você quer?" },
];

/** O que o aluno leva no fim do curso. */
const KIT = [
  "O documento-base do seu negócio, pronto pra colar em qualquer IA",
  "O diagnóstico do seu negócio, feito com a IA como consultora",
  "O problema prioritário e um plano de 30 dias em uma página",
  "Três aplicações de IA revisadas no seu negócio, uma delas pelo Jackson",
  "O assistente do seu negócio e uma rotina de uso pra seguir sozinho(a)",
  "Diário de Prompts e checklist de uso seguro",
];

const PUBLICO_SIM = [
  "Tem negócio, é MEI, autônomo(a) ou presta serviço",
  "Quer a IA ajudando a pensar, decidir e organizar, não só a escrever",
  "Nunca usou IA, ou usa só pra perguntas soltas",
  "Topa fazer no celular, com o seu negócio de verdade",
];

const PUBLICO_NAO = [
  "Quer aprender a programar ou a vender automação como serviço",
  "Procura um curso de criação de conteúdo pras redes",
  "Espera fórmula pra “ficar rico com IA”",
];

/** Respostas em texto puro — as únicas que entram no JSON-LD. */
const FAQ_TEXTO = [
  {
    q: "Preciso saber programar?",
    a: "Não. O curso não tem programação. Até a automação da parte online é feita com ferramentas sem código.",
  },
  {
    q: "Nunca usei IA. O curso é pra mim?",
    a: "É. Basta saber usar o WhatsApp e a internet no celular, ter um e-mail ativo e saber copiar e colar texto. O encontro de preparação deixa tudo funcionando antes do sábado.",
  },
  {
    q: "Qual IA eu vou aprender?",
    a: "O básico de quatro: ChatGPT, Claude, Gemini e Muse, a IA da Meta que está no WhatsApp e no Instagram. Você aprende o que cada uma faz melhor e escolhe a que combina com o seu dia a dia.",
  },
  {
    q: "É um curso de criação de conteúdo?",
    a: "Não. O foco é usar a IA como consultora: diagnosticar o negócio, decidir o que resolver primeiro e tirar do improviso as tarefas que se repetem, como atendimento e orçamento.",
  },
  {
    q: "Só tenho celular. Consigo fazer?",
    a: "Consegue. As atividades foram pensadas para os aplicativos de celular das IAs. Leve o celular carregado nos encontros presenciais.",
  },
  {
    q: "Vou precisar pagar alguma ferramenta?",
    a: "Não. Nenhuma atividade obrigatória exige assinatura paga. Usamos os planos gratuitos.",
  },
  {
    q: "E os dados dos meus clientes?",
    a: "Segurança entra logo no sábado: o que nunca colar na IA, como conferir o que ela diz e a regra da casa, que nada vai pro cliente sem revisão humana.",
  },
  {
    q: "Como funciona o curso?",
    a: "São 10 horas. Um encontro online de preparação de 1 hora, duas manhãs presenciais no sábado 30 e no domingo 31 de janeiro de 2027, das 9h ao meio-dia, e dois encontros online que somam 3 horas. Você trabalha no seu próprio negócio o tempo todo.",
  },
];

const FAQ: FaqItem[] = [
  ...FAQ_TEXTO,
  {
    q: "Onde é o presencial e quando são os encontros online?",
    a: (
      <>
        <ContentSlot label="Local do presencial e datas dos três encontros online." />
        <p className="mt-3">Enquanto isso, chama a gente no WhatsApp.</p>
      </>
    ),
  },
  {
    q: "Quanto custa?",
    a: (
      <>
        <ContentSlot label="Investimento, forma de pagamento, vagas e certificado." />
        <p className="mt-3">Enquanto isso, chama a gente no WhatsApp.</p>
      </>
    ),
  },
];

export default function IaParaEmpreendedoresPage() {
  const atendimento = wa("escola", NOME);
  const inscricaoHref = INSCRICAO_LINK ?? atendimento;

  const cursoJsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: NOME,
    description:
      "Curso híbrido de 10 horas de IA para empreendedores, sem programação: o básico do ChatGPT, do Claude, do Gemini e do Muse, o diagnóstico do negócio com a IA como consultora e a IA no atendimento e na organização do dia a dia.",
    provider: {
      "@type": "Organization",
      name: "Ousadia Marketing",
      sameAs: "https://instagram.com/ousadiamkt",
    },
    instructor: { "@type": "Person", name: "Jackson Satoyiro" },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "Blended",
      courseWorkload: "PT10H",
      startDate: "2027-01-30",
      instructor: { "@type": "Person", name: "Jackson Satoyiro" },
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

      {/* 1. Hero: Jackson com o celular na mão, à direita no computador e no
          topo no celular; texto sobre um degradê na cor do fundo. */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-x-0 top-0 -z-10 h-[66svh] lg:inset-y-0 lg:left-[48%] lg:h-auto">
          <Image
            src="/equipe/jackson-celular.webp"
            alt="Jackson Satoyiro sorrindo, com a camisa da Ousadia e o celular na mão"
            fill
            priority
            sizes="(min-width: 1024px) 52vw, 100vw"
            className="object-cover object-[50%_18%]"
          />
        </div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-deep from-40% via-ink-deep/75 via-60% to-ink-deep/10 lg:bg-gradient-to-r lg:from-ink-deep lg:from-[48%] lg:via-ink-deep/55 lg:via-[64%] lg:to-transparent"
        />
        <div
          aria-hidden
          className="absolute right-[10%] top-1/4 -z-10 hidden h-80 w-80 rounded-full bg-amarelo/25 blur-[140px] lg:block"
        />

        <div className="container-site relative flex min-h-[min(calc(100svh-4rem),58rem)] items-end pb-14 pt-[min(52vh,28rem)] lg:items-center lg:py-24">
          <div className="max-w-xl">
            <Reveal>
              <p className="inline-flex items-center gap-2.5 rounded-full border border-amarelo/50 bg-ink-void/60 px-4 py-1.5 font-mono text-xs uppercase tracking-[0.18em] text-amarelo backdrop-blur">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amarelo opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-amarelo" />
                </span>
                Primeiros Passos de IA para Empreendedores
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <h1 className="font-display mt-6 text-[clamp(2.3rem,5.6vw,4.4rem)] leading-[0.98]">
                A IA como consultora do seu negócio.{" "}
                <span className="text-amarelo">Bora junto?</span>
              </h1>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="text-body mt-6 text-lg">
                Em 10 horas com o Jackson, você aprende o básico do ChatGPT, do
                Claude, do Gemini e do Muse, faz com a IA o diagnóstico do seu
                negócio e sai com ela encaixada no seu dia a dia. Tudo no
                celular, com ferramentas gratuitas.
              </p>
            </Reveal>

            <Reveal delay={0.15}>
              <div className="mt-8 flex items-center gap-5 rounded-2xl border border-white/10 bg-ink-void/70 p-4 backdrop-blur">
                <div className="grid h-16 w-20 shrink-0 place-items-center rounded-xl bg-amarelo text-ink-void shadow-[0_0_26px_-4px_rgba(56,182,255,.7)]">
                  <span className="text-center leading-none">
                    <span className="font-display block text-xl">30·31</span>
                    <span className="font-mono block text-xs uppercase tracking-widest">
                      jan
                    </span>
                  </span>
                </div>
                <div>
                  <p className="font-display text-lg text-foreground">
                    Sábado e domingo, das 9h ao meio-dia
                  </p>
                  <p className="text-body text-sm">
                    Duas manhãs presenciais, mais 4 horas online.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.2}>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a href={inscricaoHref} className="btn btn-primary">
                  Quero minha vaga <ArrowRight size={16} />
                </a>
                <Link href="/diagnostico/ia" className="btn btn-secondary">
                  Fazer o diagnóstico grátis
                </Link>
              </div>
            </Reveal>

            <Reveal delay={0.25}>
              <dl className="mt-10 grid max-w-md grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-6">
                {[
                  { n: "10h", t: "do básico à rotina" },
                  { n: "4", t: "IAs pra aprender o básico" },
                  { n: "3", t: "aplicações revisadas no seu negócio" },
                ].map((s, i) => (
                  <div key={s.t} className={i === 0 ? "pr-4" : "px-4"}>
                    <dt className="font-display text-2xl text-amarelo lg:text-3xl">
                      {s.n}
                    </dt>
                    <dd className="text-body mt-1 text-sm leading-snug">{s.t}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 2. As quatro IAs */}
      <section className="relative overflow-hidden border-y border-white/10 bg-ink-void/60 py-10">
        <div className="container-site relative">
          <Reveal>
            <p className="text-center font-mono text-xs uppercase tracking-[0.2em] text-cinza-ink">
              O básico das IAs que já estão no seu celular
            </p>
          </Reveal>
          <ul className="mx-auto mt-6 grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
            {IAS.map((ia, i) => (
              <Reveal key={ia.nome} delay={i * 0.05}>
                <li className="card-surface flex items-center gap-3 px-4 py-3.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ia.logo}
                    alt=""
                    width={32}
                    height={32}
                    className="h-8 w-8 shrink-0"
                  />
                  <span>
                    <span className="font-display block text-base leading-tight text-foreground">
                      {ia.nome}
                    </span>
                    <span className="font-mono block text-[11px] uppercase tracking-wide text-cinza-ink">
                      {ia.de}
                    </span>
                  </span>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. Espelho da dor + a virada */}
      <section className="relative overflow-hidden section-padding">
        <div className="container-site relative">
          <div className="grid gap-14 lg:grid-cols-[1.05fr_.95fr] lg:items-start">
            <div>
              <Reveal>
                <p className="eyebrow mb-4">Talvez seja você</p>
                <h2 className="headline-section max-w-xl">
                  Você já usa IA.{" "}
                  <span className="text-amarelo">
                    Só que ela ainda não conhece o seu negócio.
                  </span>
                </h2>
              </Reveal>
              <ol className="mt-10 divide-y divide-white/10 border-y border-white/10">
                {DORES.map((d, i) => (
                  <Reveal key={d} delay={i * 0.05}>
                    <li className="flex items-baseline gap-5 py-4">
                      <span className="font-display w-8 shrink-0 text-xl text-floresta">
                        0{i + 1}
                      </span>
                      <span className="text-body text-lg">{d}</span>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </div>

            <Reveal delay={0.08} className="lg:sticky lg:top-24">
              <div className="card-surface p-7 lg:p-9">
                <p className="font-mono text-sm uppercase tracking-wide text-floresta">
                  A virada
                </p>
                <p className="font-display mt-3 text-2xl leading-snug">
                  A IA não serve só pra escrever.{" "}
                  <span className="text-amarelo">
                    Ela pode ser a consultora com quem você pensa o negócio.
                  </span>
                </p>
                <div className="text-body mt-4 space-y-4">
                  <p>
                    Quando a IA conhece o seu cliente, os seus preços e o seu
                    jeito de trabalhar, ela deixa de dar resposta genérica. Ajuda
                    a ver onde o negócio trava, a decidir o que resolver primeiro
                    e a tirar do improviso o que se repete toda semana.
                  </p>
                  <p>
                    É isso que você aprende, no seu negócio de verdade,{" "}
                    <strong className="font-semibold text-foreground">
                      com o Jackson do lado.
                    </strong>
                  </p>
                  <p className="border-l-2 border-amarelo pl-5 font-display text-lg text-foreground">
                    Você decide. A IA ajuda a pensar.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. A promessa: três papéis da IA + antes e depois */}
      <section className="relative overflow-hidden bg-ink section-padding">
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4">A promessa</p>
            <h2 className="headline-section max-w-3xl">
              Aprender o básico, diagnosticar o negócio e{" "}
              <span className="text-amarelo">colocar a IA na sua rotina</span>
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {PAPEIS.map(({ Icon, t, d }, i) => (
              <Reveal key={t} delay={i * 0.06}>
                <div className="card-surface h-full p-7">
                  <span className="grid h-11 w-11 place-items-center rounded-xl border border-amarelo/40 bg-amarelo/10 text-amarelo">
                    <Icon size={20} />
                  </span>
                  <h3 className="font-display mt-5 text-xl">{t}</h3>
                  <p className="text-body mt-2">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.1}>
            <div className="mt-12 overflow-hidden rounded-2xl border border-white/10">
              <div className="grid grid-cols-2 bg-ink-void/70 font-mono text-xs uppercase tracking-wide">
                <p className="px-5 py-3 text-cinza-ink">Antes</p>
                <p className="border-l border-white/10 px-5 py-3 text-amarelo">
                  Depois do curso
                </p>
              </div>
              <ul className="divide-y divide-white/10">
                {ANTES_DEPOIS.map((r) => (
                  <li key={r.antes} className="grid grid-cols-2">
                    <p className="text-body px-5 py-4 text-[0.95rem]">{r.antes}</p>
                    <p className="border-l border-white/10 px-5 py-4 text-[0.95rem] text-foreground">
                      {r.depois}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. O caminho (âncora usada pelo Diagnóstico de IA) */}
      <section id="modulos" className="relative scroll-mt-20 overflow-hidden section-padding">
        <div className="container-site relative">
          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
            <Reveal className="lg:sticky lg:top-24 lg:self-start">
              <p className="eyebrow mb-4">O caminho</p>
              <h2 className="headline-section">
                10 horas, do primeiro “oi” à{" "}
                <span className="text-amarelo">IA na sua rotina</span>
              </h2>
              <p className="text-body mt-5 max-w-md">
                Um encontro online pra chegar preparado(a), duas manhãs
                presenciais e dois encontros online. O problema que você escolhe
                no sábado guia tudo o que vem depois.
              </p>
              <ContentSlot
                className="mt-6"
                label="Datas dos três encontros online e local do presencial."
              />
            </Reveal>
            <ol className="space-y-3">
              {ETAPAS.map((m, i) => (
                <Reveal key={m.t} delay={i * 0.05}>
                  <li>
                    <details
                      open={i === 1}
                      className="card-surface group p-5 [&_summary::-webkit-details-marker]:hidden"
                    >
                      <summary className="flex cursor-pointer list-none items-start gap-4">
                        <span className="w-9 shrink-0 font-display text-2xl text-amarelo">
                          {m.n}
                        </span>
                        <span className="flex-1">
                          <span className="font-mono block text-[11px] uppercase tracking-wide text-floresta">
                            {m.quando}
                          </span>
                          <span className="font-display mt-1 block text-lg">{m.t}</span>
                          <span className="text-body block text-sm">{m.sub}</span>
                        </span>
                        <ChevronDown
                          size={18}
                          className="mt-1 shrink-0 text-amarelo transition-transform group-open:rotate-180"
                          aria-hidden
                        />
                      </summary>
                      <div className="mt-4 sm:pl-[3.25rem]">
                        <ul className="text-body space-y-1.5 text-sm">
                          {m.temas.map((a) => (
                            <li key={a}>· {a}</li>
                          ))}
                        </ul>
                        <p className="mt-4 text-sm text-foreground">
                          <span className="font-mono text-[11px] uppercase tracking-wide text-amarelo">
                            Você sai com ·{" "}
                          </span>
                          {m.sai}
                        </p>
                      </div>
                    </details>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 6. Método RECEITA */}
      <section className="relative overflow-hidden bg-roxo-700 section-padding">
        <GrafismoDiamonds color="#ffffff" className="absolute inset-0 opacity-[0.04]" />
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4">O método</p>
            <h2 className="headline-section max-w-2xl">
              Não existe prompt mágico. Existe{" "}
              <span className="text-amarelo">instrução clara</span>
            </h2>
            <p className="text-body mt-5 max-w-2xl">
              No sábado você aprende o Método RECEITA: sete ingredientes, numa
              palavra fácil de lembrar, pra fazer qualquer uma das quatro IAs
              responder como quem conhece o seu negócio.
            </p>
          </Reveal>
          <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {RECEITA.map((r, i) => (
              <Reveal key={r.t} delay={i * 0.04}>
                <li className="card-surface h-full p-5">
                  <span className="font-display text-4xl leading-none text-amarelo">
                    {r.l}
                  </span>
                  <h3 className="font-display mt-2 text-sm">{r.t}</h3>
                  <p className="text-body mt-1 text-xs">{r.d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 7. O que você leva + pra quem é */}
      <section className="relative overflow-hidden section-padding">
        <div className="container-site relative">
          <div className="grid gap-12 lg:grid-cols-2">
            <Reveal>
              <p className="eyebrow mb-4">O que você leva</p>
              <h2 className="headline-section max-w-xl">
                Você termina com a IA{" "}
                <span className="text-amarelo">trabalhando no seu negócio</span>
              </h2>
              <p className="text-body mt-5 max-w-md">
                Nada de exercício genérico. Tudo é feito no seu negócio, revisado
                antes de chegar no cliente, e fica com você pra continuar sem
                depender de ninguém.
              </p>
              <ul className="mt-8 space-y-3">
                {KIT.map((t) => (
                  <li key={t} className="card-surface flex items-start gap-3 p-4">
                    <Check size={18} className="mt-0.5 shrink-0 text-amarelo" aria-hidden />
                    <span className="text-body text-[0.95rem]">{t}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="card-surface p-7">
                <p className="font-mono text-xs uppercase tracking-wide text-amarelo">
                  É pra você se
                </p>
                <ul className="mt-4 space-y-3">
                  {PUBLICO_SIM.map((t) => (
                    <li key={t} className="flex items-start gap-3">
                      <Check size={18} className="mt-0.5 shrink-0 text-amarelo" aria-hidden />
                      <span className="text-body">{t}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-8 font-mono text-xs uppercase tracking-wide text-floresta">
                  Não é pra você se
                </p>
                <ul className="mt-4 space-y-3">
                  {PUBLICO_NAO.map((t) => (
                    <li key={t} className="flex items-start gap-3">
                      <span className="mt-0.5 text-destructive" aria-hidden>
                        ✕
                      </span>
                      <span className="text-body">{t}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-8 flex items-start gap-3 border-t border-white/10 pt-6 text-sm text-foreground">
                  <Lock size={16} className="mt-0.5 shrink-0 text-amarelo" aria-hidden />
                  Regra da casa: nada vai pro cliente sem revisão humana.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 8. Quem conduz */}
      <section className="relative overflow-hidden bg-ink-void section-padding">
        <div className="container-site relative">
          <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
            <Reveal>
              <div className="relative">
                <div
                  aria-hidden
                  className="absolute -inset-4 rounded-3xl bg-amarelo/15 blur-3xl"
                />
                <Image
                  src="/sobre/aula-ia.webp"
                  alt="Jackson Satoyiro dando aula de IA na Ousadia, apontando para a projeção"
                  width={1200}
                  height={800}
                  className="relative w-full rounded-2xl border border-amarelo/40 object-cover shadow-[0_24px_60px_rgba(0,0,0,.45)]"
                />
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <div>
                <p className="eyebrow mb-4">Quem conduz</p>
                <h2 className="headline-section max-w-xl">
                  <span className="text-amarelo">Jackson Satoyiro</span>, fundador
                  da Ousadia
                </h2>
                <div className="mt-6 flex flex-wrap gap-2">
                  {[
                    "Turmas presenciais desde 2020",
                    "Amazon Marketing Day",
                    "Usa a IA como consultora na Ousadia",
                  ].map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-amarelo/50 bg-amarelo/10 px-4 py-1.5 font-mono text-xs text-amarelo"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div className="text-body mt-6 space-y-4">
                  <p>
                    O Jackson foi servidor público por 18 anos antes de fundar a
                    Ousadia Marketing. Desde 2020 conduz turmas presenciais de
                    marketing no Norte do Brasil e o Amazon Marketing Day,
                    congresso de marketing feito na Amazônia.
                  </p>
                  <p>
                    Na Ousadia, a IA já é consultora do dia a dia: ajuda a
                    diagnosticar, planejar e organizar os processos da empresa.
                    É isso que ele ensina no curso, do jeito dele: uma ideia por
                    vez, com exemplo de negócio daqui e muito tempo de prática.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 9. Diagnóstico grátis */}
      <section className="relative overflow-hidden section-padding">
        <div className="container-site relative">
          <Reveal>
            <div className="card-surface mx-auto flex max-w-4xl flex-col items-start gap-6 p-8 md:flex-row md:items-center md:justify-between lg:p-10">
              <div>
                <p className="font-mono text-xs uppercase tracking-wide text-floresta">
                  Comece agora, de graça
                </p>
                <h2 className="font-display mt-2 text-2xl lg:text-3xl">
                  Faça o Diagnóstico de IA do seu negócio
                </h2>
                <p className="text-body mt-2 max-w-lg">
                  Em cerca de 5 minutos você descobre em que nível está e recebe
                  as primeiras ações pra aplicar hoje.
                </p>
              </div>
              <Link href="/diagnostico/ia" className="btn btn-primary shrink-0">
                Fazer o diagnóstico <ArrowRight size={16} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 10. Turma */}
      <section className="relative overflow-hidden bg-roxo-700 section-padding">
        <GrafismoDiamonds color="#ffffff" className="absolute inset-0 opacity-[0.04]" />
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4 text-center">Turma de janeiro</p>
            <h2 className="headline-section mx-auto max-w-2xl text-center">
              Sábado 30 e domingo 31 de janeiro,{" "}
              <span className="text-amarelo">das 9h ao meio-dia</span>
            </h2>
            <p className="text-body mx-auto mt-5 max-w-xl text-center">
              Duas manhãs presenciais, um encontro online de preparação e dois
              encontros online depois. Dez horas no total.
            </p>
          </Reveal>
          <ContentSlot
            className="mx-auto mt-10 max-w-xl"
            label="Local do presencial, vagas, investimento, forma de pagamento e certificado."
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

      {/* 11. FAQ */}
      <section className="relative overflow-hidden section-padding">
        <div className="container-site relative max-w-3xl">
          <Reveal>
            <p className="eyebrow mb-4">Dúvidas</p>
            <h2 className="headline-section mb-10">Perguntas frequentes</h2>
          </Reveal>
          <FaqList items={FAQ} />
          <Reveal>
            <Link
              href="/escola"
              className="mt-10 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-amarelo hover:underline"
            >
              ← Ver todos os cursos da Escola
            </Link>
          </Reveal>
        </div>
      </section>

      <CtaFinal
        title={
          <>
            A IA já está no seu celular.{" "}
            <span className="text-amarelo">Bora colocar ela pra pensar com você?</span>
          </>
        }
        lead="Dez horas pra aprender o básico, diagnosticar o seu negócio e sair com a IA na sua rotina."
        ctaLabel="Quero minha vaga"
        href={inscricaoHref}
        waveColor="var(--ink-deep)"
      />
    </>
  );
}
