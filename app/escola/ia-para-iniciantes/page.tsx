import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { PageHero } from "@/components/sections/PageHero";
import { CtaFinal } from "@/components/sections/CtaFinal";
import { FaqList, FaqJsonLd, type FaqItem } from "@/components/sections/Faq";
import { ContentSlot } from "@/components/ui/MediaSlot";
import { GrafismoDiamonds, Paddle } from "@/components/ui/Motifs";
import { SITE, wa } from "@/lib/site";

export const metadata: Metadata = {
  title: "Primeiros Passos de IA para Empreendedores | Curso com Jackson Satoyiro · Escola Ousadia",
  description:
    "Curso híbrido de IA para quem tem negócio: 10 horas, sendo 6 presenciais (sábado 30 e domingo 31 de janeiro de 2027, das 9h ao meio-dia) e 4 online. Você sai com posts do mês, respostas para o WhatsApp e modelo de orçamento prontos. Sem programação, com planos gratuitos. Com Jackson Satoyiro.",
  alternates: { canonical: `${SITE.url}/escola/ia-para-iniciantes` },
};

/**
 * Landing do curso "Primeiros Passos de IA para Empreendedores".
 *
 * Reescrita em 01/01/2027 a pedido do usuário: a página do antigo curso
 * gravado "Inteligência Artificial do Zero à Prática" (30h, 8 módulos) passou
 * a anunciar o curso híbrido de IA para empreendedores: 6h presenciais no
 * sábado 30 e no domingo 31/01/2027, das 9h ao meio-dia, mais 4h online,
 * 10h no total. O endereço continua o mesmo porque o Diagnóstico de IA leva
 * pra cá (`lib/diagnostico-ia.ts`, inclusive a âncora `#modulos`).
 *
 * Ainda não informados pelo usuário (aparecem como "pendente" e as CTAs caem
 * no WhatsApp): datas e formato das 4h online, local do presencial, vagas,
 * investimento e certificado.
 */

/** Checkout do curso. Vazio = WhatsApp de atendimento. */
const INSCRICAO_LINK: string | null = null;

const NOME = "Primeiros Passos de IA para Empreendedores";

const NAO_E = [
  "Não é curso de programação.",
  "Não ensina a “ficar rico com IA”.",
  "Não trata a IA como fonte infalível: ela é um assistente rápido, que erra e precisa de alguém no comando. Você.",
];

const PUBLICO = [
  { t: "Dono de pequeno negócio e MEI", d: "Pra vender mais e se organizar.", ex: "Posts, atendimento, cardápio, orçamento" },
  { t: "Autônomo e prestador de serviço", d: "Pra responder cliente e montar proposta sem perder a noite.", ex: "Respostas prontas, agenda, propostas" },
  { t: "Creator que vende", d: "Pra divulgar o que você vende com mais ideia e menos tempo.", ex: "Ideias, roteiros, legendas e peças visuais" },
  { t: "Quem nunca usou IA", d: "Pra perder o medo e começar do zero, no celular.", ex: "Primeira conversa com um assistente" },
];

const FORMATO = [
  { valor: "10h", label: "de curso no total" },
  { valor: "6h", label: "presenciais, em 2 manhãs" },
  { valor: "4h", label: "online" },
  { valor: "70%", label: "do tempo em prática" },
];

/** Agenda: os dois encontros presenciais e a parte online. */
const AGENDA = [
  { h: "Sábado 30/01", t: "Encontro presencial 1, das 9h ao meio-dia: IA no seu negócio" },
  { h: "Domingo 31/01", t: "Encontro presencial 2, das 9h ao meio-dia: IA que vende" },
  { h: "Online", t: "4 horas online: IA no automático e revisão do seu kit" },
];

/** As três etapas do curso (10h). */
const ETAPAS: { t: string; carga: string; temas: string[]; sai: string }[] = [
  {
    t: "Presencial 1 · IA no seu negócio",
    carga: "3h · sábado 30/01",
    temas: [
      "O que é IA, o que ela faz e onde ela erra",
      "Conhecendo ChatGPT, Gemini, Claude e Copilot",
      "Escrever pedidos que funcionam com o Método RECEITA",
    ],
    sai: "Dez prompts testados no seu próprio negócio",
  },
  {
    t: "Presencial 2 · IA que vende",
    carga: "3h · domingo 31/01",
    temas: [
      "Calendário de posts do mês",
      "Atendimento no WhatsApp: respostas prontas pro que o cliente mais pergunta",
      "Orçamento e proposta em minutos",
      "Plano da semana em uma página",
    ],
    sai: "Posts do mês, roteiro de atendimento e modelo de orçamento prontos",
  },
  {
    t: "Online · IA no automático",
    carga: "4h",
    temas: [
      "Uma automação simples ou um assistente personalizado, sem código",
      "IA responsável: LGPD, dados de cliente e respostas inventadas",
      "Revisão do seu kit antes de usar com cliente de verdade",
    ],
    sai: "Uma automação ou assistente funcionando e o kit revisado",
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

const FIOS = [
  {
    t: "Diário de Prompts",
    d: "Você guarda os prompts que funcionaram no seu negócio. No fim do curso, ele vira a sua biblioteca pessoal.",
  },
  {
    t: "Seu negócio no centro",
    d: "Cada exercício usa o seu negócio de verdade: o seu cliente, o seu produto, a sua cidade.",
  },
  {
    t: "IA responsável",
    d: "Privacidade, LGPD, dados de cliente e respostas inventadas aparecem dentro das tarefas, na hora em que o risco surge.",
  },
];

/** O que o aluno leva no fim do curso. */
const KIT = [
  "Dez prompts testados no seu negócio, guardados no seu Diário de Prompts",
  "Calendário de posts de um mês",
  "Roteiro de atendimento para o WhatsApp",
  "Modelo de orçamento ou proposta",
  "Uma automação simples ou assistente personalizado",
  "Checklist de uso responsável antes de usar com cliente",
];

/** Respostas em texto puro — as únicas que entram no JSON-LD. */
const FAQ_TEXTO = [
  {
    q: "Preciso saber programar?",
    a: "Não. O curso não tem programação. Até a automação da parte online é feita com ferramentas sem código.",
  },
  {
    q: "Nunca usei IA. O curso é pra mim?",
    a: "É. Basta saber usar o WhatsApp e a internet no celular, ter um e-mail ativo e saber copiar e colar texto. A gente começa do zero.",
  },
  {
    q: "Só tenho celular. Consigo fazer?",
    a: "Consegue. As atividades foram pensadas para os aplicativos de celular dos assistentes de IA. Leve o celular carregado nos encontros presenciais.",
  },
  {
    q: "Vou precisar pagar alguma ferramenta?",
    a: "Não. Nenhuma atividade obrigatória exige assinatura paga. Usamos os planos gratuitos dos assistentes.",
  },
  {
    q: "Como funciona o curso?",
    a: "São 10 horas no total. Seis são presenciais, em duas manhãs: sábado 30 e domingo 31 de janeiro de 2027, das 9h ao meio-dia. As outras quatro são online. Você leva o celular e um problema real do seu negócio, e 70% do tempo é prática.",
  },
  {
    q: "A IA vai tomar o meu negócio?",
    a: "Não. Ela acelera tarefas. Quem decide, revisa, atende e conhece o cliente continua sendo você. Quem entende a ferramenta ganha tempo pra cuidar do que importa.",
  },
];

const FAQ: FaqItem[] = [
  ...FAQ_TEXTO,
  {
    q: "Onde é o presencial e quando é a parte online?",
    a: (
      <>
        <ContentSlot label="Local do presencial e datas e formato das 4 horas online." />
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
      "Curso híbrido de 10 horas de IA para empreendedores, sem programação: assistentes de IA, Método RECEITA, conteúdo, atendimento, orçamento, produtividade e automação sem código, com 70% do tempo em prática.",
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

      <PageHero
        eyebrow="Curso híbrido · 10 horas · 6h presenciais + 4h online · com Jackson Satoyiro"
        motif="river"
        title={
          <>
            Primeiros Passos de IA{" "}
            <span className="text-amarelo">para Empreendedores</span>
          </>
        }
        lead="Em um fim de semana, você sai com a IA trabalhando no seu negócio: posts do mês, respostas prontas para o WhatsApp e orçamento que se escreve em minutos. Sem programação, com ferramentas gratuitas e exemplos de negócios daqui."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <a href={inscricaoHref} className="btn btn-primary">
            Quero minha vaga <ArrowRight size={16} />
          </a>
          <span className="font-mono text-xs text-cinza-ink">
            Sábado 30 e domingo 31/01/2027 · 9h ao meio-dia · presencial + 4h online
          </span>
        </div>
      </PageHero>

      {/* Por que */}
      <section className="relative overflow-hidden bg-ink section-padding">
        <Paddle className="motif motif-soft text-amarelo right-[8%] top-12 hidden w-20 rotate-6 lg:block" />
        <div className="container-site relative">
          <div className="grid gap-12 lg:grid-cols-[1.2fr_.8fr]">
            <Reveal>
              <p className="eyebrow mb-4">IA como ferramenta do seu negócio</p>
              <h2 className="headline-section max-w-2xl">
                A IA já está no seu celular. Falta colocar ela pra trabalhar
              </h2>
              <div className="text-body mt-8 space-y-5 text-lg">
                <p>
                  Ela já está no WhatsApp, no buscador e no Canva. Quem tem
                  negócio pequeno ganha mais com ela nas tarefas de todo dia:
                  responder cliente, montar post, fazer orçamento, organizar a
                  semana.
                </p>
                <p>
                  Isso se aprende em horas, não em meses. Em duas manhãs você já
                  sai usando.
                </p>
                <p>
                  E o risco também é real: respostas inventadas, dados de
                  clientes vazados, golpes com voz e imagem falsas.{" "}
                  <strong className="font-semibold text-foreground">
                    Usar com segurança também se aprende.
                  </strong>
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="card-surface h-full p-7">
                <p className="font-mono text-xs uppercase tracking-wide text-amarelo">
                  O que o curso não é
                </p>
                <ul className="mt-5 space-y-4">
                  {NAO_E.map((t) => (
                    <li key={t} className="flex items-start gap-3">
                      <span className="mt-0.5 text-destructive" aria-hidden>
                        ✕
                      </span>
                      <span className="text-body text-[0.95rem]">{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Público */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--ink)"
        />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Público</p>
            <h2 className="headline-section max-w-2xl">
              Pra quem tem negócio e quer a IA trabalhando a favor
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PUBLICO.map((p, i) => (
              <Reveal key={p.t} delay={i * 0.05}>
                <div className="card-surface flex h-full flex-col p-6">
                  <h3 className="font-display text-lg">{p.t}</h3>
                  <p className="text-body mt-2 text-sm">{p.d}</p>
                  <p className="mt-auto pt-4 font-mono text-[11px] uppercase tracking-wide text-floresta-deep">
                    No curso · {p.ex}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Formato e agenda */}
      <section className="relative overflow-hidden bg-roxo section-padding">
        <GrafismoDiamonds
          color="#ffffff"
          className="absolute inset-0 opacity-[0.04]"
        />
        <div className="container-site relative">
          <div className="grid gap-12 lg:grid-cols-[.9fr_1.1fr]">
            <Reveal>
              <p className="eyebrow mb-4">Formato</p>
              <h2 className="headline-section">
                Duas manhãs presenciais{" "}
                <span className="text-amarelo">e 4 horas online</span>
              </h2>
              <p className="text-body mt-5 max-w-md">
                No presencial, a maior parte do tempo é você fazendo no seu
                celular, com o Jackson do lado. Na parte online, você coloca a
                IA no automático e revisa o seu kit antes de usar com cliente.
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
                {AGENDA.map((a) => (
                  <li key={a.h} className="flex gap-5 px-4 py-3.5">
                    <span className="w-28 shrink-0 font-mono text-xs uppercase tracking-wide text-amarelo">
                      {a.h}
                    </span>
                    <span className="text-sm text-foreground">{a.t}</span>
                  </li>
                ))}
              </ol>
              <ContentSlot
                className="mt-4"
                label="Datas e formato das 4 horas online e local do presencial."
              />
            </Reveal>
          </div>
        </div>
      </section>

      {/* Quem conduz */}
      <section className="relative overflow-hidden bg-ink-void section-padding">
        <div className="container-site relative">
          <div className="grid items-center gap-12 lg:grid-cols-[.85fr_1.15fr]">
            <Reveal>
              <Image
                src="/sobre/aula-revisao.webp"
                alt="Jackson Satoyiro dando aula diante de um flip chart com a revisão do dia"
                width={540}
                height={675}
                className="mx-auto w-full max-w-sm rounded-2xl border-2 border-amarelo object-cover shadow-[0_24px_60px_rgba(0,0,0,.35)]"
              />
            </Reveal>
            <Reveal delay={0.08}>
              <div>
                <p className="eyebrow mb-4">Quem conduz</p>
                <h2 className="headline-section max-w-xl">
                  Conheça <span className="text-amarelo">Jackson Satoyiro</span>,
                  quem vai conduzir o curso
                </h2>
                <div className="mt-6 flex flex-wrap gap-2">
                  {[
                    "Fundador da Ousadia",
                    "Turmas presenciais desde 2020",
                    "Amazon Marketing Day",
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
                    marketing e conteúdo no Norte do Brasil, e o Amazon
                    Marketing Day, congresso de marketing feito na Amazônia.
                  </p>
                  <p>
                    No Primeiros Passos de IA para Empreendedores, ele leva o
                    mesmo jeito de ensinar: uma ideia por vez, com exemplo de
                    negócio da região, e muito tempo de prática. Pra quem chega
                    com medo de “não saber mexer”, o primeiro objetivo é sair da
                    primeira manhã com a IA já resolvendo uma tarefa do seu
                    negócio.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Conteúdo (âncora usada pelo Diagnóstico de IA) */}
      <section id="modulos" className="fold-light relative scroll-mt-20 overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--ink-void)"
        />
        <div className="container-site relative section-padding">
          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
            <Reveal>
              <p className="eyebrow mb-4">O conteúdo</p>
              <h2 className="headline-section">
                10 horas, do primeiro “oi” ao negócio no automático
              </h2>
              <p className="text-body mt-5 max-w-md">
                Entender, conversar, instruir com precisão, aplicar no que vende
                e colocar no automático. Cada etapa termina com uma entrega pro
                seu negócio.
              </p>
              <p className="text-body mt-6 max-w-md border-l-2 border-floresta-deep pl-4 text-sm">
                <strong>Já usa IA?</strong> O conteúdo mais denso está no
                domingo (conteúdo, atendimento e orçamento) e na parte online
                (automação). O sábado serve de revisão rápida.
              </p>
            </Reveal>
            <Reveal delay={0.06}>
              <ol className="space-y-3">
                {ETAPAS.map((m, i) => (
                  <li key={m.t}>
                    <details className="card-surface group p-5 [&_summary::-webkit-details-marker]:hidden">
                      <summary className="flex cursor-pointer list-none items-start gap-4">
                        <span className="w-8 shrink-0 font-display text-xl text-amarelo">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="flex-1">
                          <h3 className="font-display text-base">{m.t}</h3>
                          <span className="font-mono text-[11px] uppercase tracking-wide text-cinza-ink">
                            {m.carga}
                          </span>
                        </span>
                        <ChevronDown
                          size={18}
                          className="mt-1 shrink-0 text-amarelo transition-transform group-open:rotate-180"
                          aria-hidden
                        />
                      </summary>
                      <div className="mt-4 pl-12">
                        <ul className="text-body space-y-1.5 text-sm">
                          {m.temas.map((a) => (
                            <li key={a}>· {a}</li>
                          ))}
                        </ul>
                        <p className="text-body mt-4 text-sm">
                          <span className="font-mono text-[11px] uppercase tracking-wide text-floresta-deep">
                            Você sai com ·{" "}
                          </span>
                          {m.sai}
                        </p>
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Método RECEITA e os fios condutores */}
      <section className="relative overflow-hidden bg-ink section-padding">
        <div className="container-site relative">
          <Reveal>
            <p className="eyebrow mb-4">O método</p>
            <h2 className="headline-section max-w-2xl">
              Não existe prompt mágico. Existe{" "}
              <span className="text-amarelo">instrução clara</span>
            </h2>
            <p className="text-body mt-5 max-w-2xl">
              No primeiro encontro você aprende o Método RECEITA: sete
              ingredientes, numa palavra fácil de lembrar, pra escrever pedidos
              que funcionam de primeira, sem depender de prompt pronto da
              internet.
            </p>
          </Reveal>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-7">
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
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {FIOS.map((f, i) => (
              <Reveal key={f.t} delay={i * 0.06}>
                <div className="card-surface h-full p-7">
                  <p className="font-mono text-xs uppercase tracking-wide text-amarelo">
                    Atravessa o curso
                  </p>
                  <h3 className="font-display text-lg mt-2">{f.t}</h3>
                  <p className="text-body mt-2 text-sm">{f.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Kit do seu negócio */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider
          className="absolute inset-x-0 top-0 rotate-180"
          color="var(--ink)"
        />
        <div className="container-site relative section-padding">
          <div className="grid gap-12 lg:grid-cols-2">
            <Reveal>
              <p className="eyebrow mb-4">O que você leva</p>
              <h2 className="headline-section max-w-xl">
                Você termina com o{" "}
                <span className="text-floresta-deep">kit do seu negócio</span>
              </h2>
              <p className="text-body mt-5 max-w-md">
                Nada de exercício genérico: tudo o que você faz no curso é pro
                seu negócio de verdade, e no fim está pronto pra usar na
                segunda-feira.
              </p>
            </Reveal>
            <Reveal delay={0.06}>
              <ul className="space-y-3">
                {KIT.map((t) => (
                  <li key={t} className="card-surface flex items-start gap-3 p-4">
                    <span className="mt-0.5 text-floresta" aria-hidden>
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
            <p className="eyebrow mb-4 text-center">Turma</p>
            <h2 className="headline-section mx-auto max-w-2xl text-center">
              Sábado 30 e domingo 31 de janeiro,{" "}
              <span className="text-amarelo">das 9h ao meio-dia</span>
            </h2>
            <p className="text-body mx-auto mt-5 max-w-xl text-center">
              Seis horas presenciais em duas manhãs, mais quatro horas online.
              Dez horas no total, com 70% de prática.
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
            Um fim de semana que vira{" "}
            <span className="text-amarelo">ferramenta pro ano inteiro.</span>
          </>
        }
        lead="Dez horas pra colocar a IA trabalhando no seu negócio, com autonomia, senso crítico e responsabilidade."
        ctaLabel="Quero minha vaga"
        href={inscricaoHref}
        waveColor="var(--paper)"
      />
    </>
  );
}
