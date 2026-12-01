import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { PageHero } from "@/components/sections/PageHero";
import { FaqJsonLd, FaqList } from "@/components/sections/Faq";
import { Estagio, type EstagioTipo } from "@/components/ui/Estagio";
import { PLATAFORMA_URL, wa } from "@/lib/site";
import { FONTE_REGISTRO, numerosLiberados } from "@/lib/numeros";

/**
 * /creators-da-amazonia — página do parceiro, do instituto e de quem avalia
 * (copy 5.0, seção 5). Abre sem cadastro, com âncoras diretas.
 *
 * Fica fora do menu até a Etapa 6 do plano (docs/plano-site-5-0.md).
 * Vídeo e capturas do MVP só entram quando houver captura datada do fluxo
 * real (nota interna da copy).
 */

export const metadata: Metadata = {
  alternates: { canonical: "/creators-da-amazonia" },
  title: "Creators da Amazônia | Inclusão produtiva digital na Amazônia",
  description:
    "A iniciativa da OUSADIA que forma creators amazônidas, conecta talento e empresa e testa um marketplace de trabalho remunerado. Modelo, estágio e indicadores abertos.",
};

const MODELO = [
  {
    frente: "Formação",
    funcao: "Gera e qualifica o talento.",
    receita: "Matrícula hoje. Turma patrocinada é o caminho que estamos abrindo.",
  },
  {
    frente: "Agência",
    funcao: "Prova o trabalho do creator em campanha paga.",
    receita: "Contrato de serviço. É o que sustenta a operação hoje.",
  },
  {
    frente: "Plataforma",
    funcao: "Conecta talento e empresa sem passar por nós.",
    receita: "Nenhuma. A taxa sobre o job é a aposta, e ainda não foi testada.",
  },
];

const ESTAGIO: { item: string; tipo: EstagioTipo }[] = [
  { item: "Formação e campanhas", tipo: "operacao" },
  { item: "Conexão por comunidade (WhatsApp)", tipo: "operacao" },
  { item: "Plataforma web: perfil, portfólio, busca e match", tipo: "teste" },
  { item: "Taxa sobre o job", tipo: "planejado" },
  { item: "Pagamento pela plataforma", tipo: "planejado" },
  { item: "Selo Creators com banca", tipo: "planejado" },
  { item: "Registro de Renda público por município", tipo: "construcao" },
];

const DIFERENCIAL = [
  {
    t: "A gente forma quem entrega.",
    d: "Ninguém entra em campanha sem passar pela trilha. A Ousadia revisa antes de o cliente ver.",
  },
  {
    t: "Quem grava mora aqui.",
    d: "Conhece o rio, a feira, a cooperativa e o sotaque. Isso aparece no vídeo e o público percebe.",
  },
  {
    t: "Soft skill é parte da nota.",
    d: "Briefing, prazo, preço e conversa com cliente entram na trilha junto com roteiro e edição.",
  },
  {
    t: "A renda fica na região.",
    d: "O dinheiro da campanha é pago a creator que mora no território, e a gente registra quanto foi.",
  },
];

const ESCALA = [
  { t: "Validar a transação.", d: "Taxa, fluxo de pagamento e disposição a pagar." },
  { t: "Padronizar a curadoria.", d: "Rubrica de avaliação, critério do Selo, registro de renda estruturado." },
  { t: "Repetir em outro município.", d: "Só depois dos passos 1 e 2." },
  { t: "Bio-commerce.", d: "Só depois do marketplace de serviço funcionar." },
];

const FAQ_TXT = [
  {
    q: "A OUSADIA é agência, escola ou startup?",
    a: "As três coisas, e é isso que faz funcionar. A escola forma o creator. A agência coloca ele em campanha paga e responde pela entrega. A plataforma é o produto que estamos validando para que ele seja contratado sem passar por nós.",
  },
  {
    q: "A plataforma já funciona?",
    a: "Sim, de ponta a ponta: cadastro, perfil, busca e match. Está em fase de teste e começando a receber as primeiras oportunidades das empresas. O pagamento é combinado direto entre as partes, fora dela. A taxa sobre o job ainda não foi testada.",
  },
  {
    q: "Posso contratar direto ou preciso passar pela agência?",
    a: "Pode direto: busca o perfil na plataforma e combina com o creator. Para projeto com direção, roteiro, squad e revisão, fala com a gente. Em contratação direta, a agência não responde pela entrega.",
  },
  {
    q: "Minha empresa não é da Amazônia. Faz sentido?",
    a: "Faz, se você vende algo que nasce aqui ou fala com quem vive aqui. Os creators estão no território, o atendimento é online.",
  },
  {
    q: "Preciso ter muitos seguidores para ser creator?",
    a: "Não. UGC é conteúdo feito para a marca usar. O que conta é entregar o briefing, não o tamanho do seu perfil.",
  },
  {
    q: "Como vocês ganham dinheiro?",
    a: "Hoje: formação e contrato de serviço da agência. Amanhã: taxa sobre o job intermediado, mais turmas patrocinadas. A segunda linha é a que estamos testando.",
  },
  {
    q: "Por que usar a plataforma se dá para contratar no WhatsApp?",
    a: "Por histórico, portfólio, escopo registrado e avaliação. Estamos testando exatamente quais desses benefícios justificam a adoção e, depois, a taxa.",
  },
  {
    q: "Qual impacto vocês buscam?",
    a: "Renda para jovem amazônida e acesso a mercado para o negócio da região, com foco em sociobiodiversidade. A contribuição ambiental é indireta e não quantificada.",
  },
  {
    q: "Vocês garantem trabalho depois do curso?",
    a: "Não. A trilha prepara, a comunidade e a plataforma aproximam. Contratação depende de qualidade, disponibilidade e demanda.",
  },
  {
    q: "O Selo Creators já existe?",
    a: "Não. Está planejado. Hoje falamos “formado” e “participante da comunidade”.",
  },
  {
    q: "Como vejo os resultados?",
    a: "Na página de impacto, com a definição de cada indicador e a situação do registro. Informação institucional adicional, sob pedido.",
  },
];

const ANCORAS = [
  { href: "#modelo", label: "Modelo" },
  { href: "#estagio", label: "Estágio" },
  { href: "#diferencial", label: "Diferencial" },
  { href: "#mercado", label: "Mercado" },
  { href: "#bioeconomia", label: "Bioeconomia" },
  { href: "#escala", label: "Escala" },
  { href: "#perguntas", label: "Perguntas" },
];

export default function CreatorsDaAmazoniaPage() {
  const [ativos, renda] = numerosLiberados(["trilha-ugc-ativos", "trilha-ugc-renda"]);

  return (
    <>
      <FaqJsonLd items={FAQ_TXT} />

      <PageHero
        eyebrow="Uma iniciativa da OUSADIA · Altamira, Pará · MVP em teste"
        title={
          <>
            Da formação à renda, com a{" "}
            <span className="text-amarelo">conta aberta</span>.
          </>
        }
        lead="Creators da Amazônia forma jovens amazônidas, prova o trabalho deles em campanha paga e conecta esse talento a quem precisa de conteúdo. Nasceu dentro da agência-escola OUSADIA, em Altamira. Nesta página está o modelo, o que já funciona e o que ainda estamos testando."
        motif="river"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <a
            href={PLATAFORMA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary whitespace-nowrap"
          >
            Acessar a plataforma <ArrowRight size={16} />
          </a>
          <a href="#estagio" className="btn btn-secondary whitespace-nowrap">
            O que está pronto e o que falta
          </a>
          <Link href="/impacto" className="btn btn-secondary whitespace-nowrap">
            Ver os indicadores
          </Link>
        </div>
        <nav aria-label="Seções da página" className="mt-8">
          <ul className="flex flex-wrap gap-2">
            {ANCORAS.map((a) => (
              <li key={a.href}>
                <a
                  href={a.href}
                  className="inline-block rounded-full border border-white/15 px-3 py-1 font-mono text-[0.68rem] uppercase tracking-wider text-cinza-ink transition-colors hover:border-amarelo hover:text-amarelo"
                >
                  {a.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      {/* ============ #modelo (claro) ============ */}
      <section id="modelo" className="fold-light relative scroll-mt-20 overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--ink)" />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Como o negócio se sustenta</p>
            <h2 className="headline-section max-w-3xl">
              A escola forma. A agência prova. A plataforma escala.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {MODELO.map((m, i) => (
              <Reveal key={m.frente} delay={i * 0.06}>
                <article className="card-surface h-full p-6">
                  <p className="font-mono text-[0.65rem] uppercase tracking-widest text-[var(--floresta-deep)]">
                    0{i + 1}
                  </p>
                  <h3 className="mt-2 font-display text-2xl">{m.frente}</h3>
                  <p className="mt-3 text-sm font-semibold text-[#241044]">{m.funcao}</p>
                  <p className="text-body mt-3 text-sm">
                    <span className="font-mono text-[0.65rem] uppercase tracking-widest">
                      Receita ·{" "}
                    </span>
                    {m.receita}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.2}>
            <p className="text-body mt-10 max-w-3xl">
              A agência paga a conta hoje. A formação alimenta a oferta de
              talento. A plataforma é a aposta de escala, e a taxa sobre o job é
              a hipótese que precisa ser testada com cliente pagando. Não
              chamamos o que o creator recebe de receita nossa.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ #estagio (escuro) ============ */}
      <section id="estagio" className="relative scroll-mt-20 overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--paper)" />
        <div className="container-site relative section-padding grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <Reveal>
            <p className="eyebrow mb-4">O que existe, o que está em teste, o que é plano</p>
            <h2 className="headline-section">
              Começamos pela demanda real, no WhatsApp, antes de automatizar.
            </h2>
            <div className="text-body mt-6 space-y-4">
              <p>
                Três grupos, um por trilha. O de UGC é o mais ativo: empresa
                entra, manda briefing, fecha com o creator, paga direto.
                {ativos && renda && (
                  <>
                    {" "}Cerca de 30 jovens participam. Dez já receberam por
                    trabalho com negócios locais.
                  </>
                )}
              </p>
              <p>
                Esse é o sinal que a gente tinha para buscar:{" "}
                <strong className="font-semibold text-foreground">o match funciona</strong>.
                A plataforma web já faz o caminho inteiro, do cadastro ao match,
                e começa agora a receber as primeiras oportunidades das empresas.
                O que falta é capturar a transação e medir a repetição.
              </p>
            </div>
            {ativos && renda && (
              <p className="mt-6 font-mono text-[0.65rem] uppercase tracking-widest text-cinza-ink">
                {FONTE_REGISTRO} {renda.recorte}
              </p>
            )}
          </Reveal>
          <Reveal delay={0.1}>
            <ul className="card-surface divide-y divide-white/10">
              {ESTAGIO.map((e) => (
                <li key={e.item} className="flex items-center justify-between gap-4 px-5 py-4">
                  <span className="text-sm">{e.item}</span>
                  <Estagio tipo={e.tipo} />
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href={PLATAFORMA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary whitespace-nowrap"
              >
                Experimentar a plataforma <ArrowRight size={16} />
              </a>
              <a href={wa("demonstracao")} className="btn btn-secondary whitespace-nowrap">
                Pedir uma demonstração
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ #diferencial (roxo) ============ */}
      <section id="diferencial" className="relative scroll-mt-20 overflow-hidden bg-roxo-700">
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Por que nós</p>
            <h2 className="headline-section max-w-3xl">
              Não listamos perfil. Formamos gente e respondemos pela entrega.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {DIFERENCIAL.map((d, i) => (
              <Reveal key={d.t} delay={i * 0.05}>
                <article className="h-full rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                  <h3 className="font-display text-xl text-amarelo">{d.t}</h3>
                  <p className="text-body mt-2 text-sm">{d.d}</p>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.2}>
            <p className="text-body mt-10 max-w-3xl">
              Agência de publicidade, freelancer por indicação, equipe interna e
              plataforma nacional de influenciador são alternativas legítimas.
              Nenhuma delas entrega creator formado e morador do território. O
              que vamos medir nos próximos meses é se essa combinação gera
              contratação repetida.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ #mercado + #bioeconomia (claro) ============ */}
      <section className="fold-light relative overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--roxo-700)" />
        <div className="container-site relative section-padding grid gap-14 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <div id="mercado" className="scroll-mt-24">
              <p className="eyebrow mb-4">Quem paga e por quê</p>
              <h2 className="headline-section">
                Começamos por quem precisa de conteúdo todo mês.
              </h2>
              <div className="text-body mt-6 space-y-4">
                <p>
                  O mercado de entrada é o negócio com demanda recorrente e
                  capacidade de contratar: cooperativa e bionegócio que vendem
                  origem, marca com ativo da biodiversidade, comércio e serviço
                  do Norte, instituição com agenda de eventos.
                </p>
                <p>
                  Altamira é o ponto de partida porque é onde a oferta de talento
                  e a demanda já existem e a gente já atende. Expandir município
                  depende de três coisas: cliente pagando, job repetido e
                  capacidade de entrega.
                </p>
                <p>
                  A monetização da plataforma é uma taxa clara sobre o trabalho
                  intermediado. Ela só se justifica se a ferramenta resolver
                  escopo, histórico e segurança da contratação. Preço, taxa e
                  aceitação ainda serão testados com cliente real.
                </p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div id="bioeconomia" className="scroll-mt-24">
              <p className="eyebrow mb-4">Por que sociobiodiversidade</p>
              <h2 className="headline-section">
                O valor do produto também está na origem dele.
              </h2>
              <div className="text-body mt-6 space-y-4">
                <p>
                  Quem vende cacau, açaí, óleo ou artesanato vende origem. Origem
                  se prova com imagem, pessoa e processo. É exatamente o que um
                  creator do território grava melhor do que uma equipe que chega
                  de avião.
                </p>
                <p>
                  Estamos montando essa oferta: a{" "}
                  <strong className="font-semibold text-[#241044]">Origem</strong>,
                  pacote de conteúdo gravado na cadeia. Seguimos atendendo outros
                  setores, porque é o que mantém job na mão dos jovens enquanto
                  essa frente cresce.
                </p>
                <p>
                  Não produzimos ativo da biodiversidade e não medimos
                  conservação. Nossa contribuição é ajudar quem vive da floresta
                  em pé a vender melhor.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ #escala (escuro) ============ */}
      <section id="escala" className="relative scroll-mt-20 overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--paper)" />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Como pretendemos crescer</p>
            <h2 className="headline-section max-w-3xl">
              Uma metodologia que viaja sem apagar o lugar.
            </h2>
            <p className="text-body mt-6 max-w-3xl">
              O caminho é reduzir trabalho manual por job: trilha replicável,
              parceiro local em cada município e ferramenta que organize
              descoberta, escopo e histórico. A identidade de cada território
              continua sendo do território.
            </p>
            <p className="mt-8 font-mono text-xs uppercase tracking-widest text-cinza-ink">
              Ordem de prioridade, não cronograma garantido
            </p>
          </Reveal>
          <ol className="mt-5 grid gap-4 md:grid-cols-4">
            {ESCALA.map((e, i) => (
              <Reveal key={e.t} delay={i * 0.05}>
                <li className="card-surface h-full p-5">
                  <span className="font-display text-3xl text-amarelo">{i + 1}</span>
                  <h3 className="mt-2 font-display text-lg">{e.t}</h3>
                  <p className="text-body mt-1 text-sm">{e.d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
          <Reveal delay={0.2}>
            <div className="mt-10 max-w-3xl border-l-2 border-amarelo pl-5">
              <p className="font-mono text-[0.65rem] uppercase tracking-widest text-amarelo">
                Inteligência artificial
              </p>
              <p className="text-body mt-2">
                Hoje a IA está em dois lugares: na formação, como matéria, e na
                nossa operação, em roteiro, legenda e triagem de briefing.
                Matching e controle de qualidade por IA são plano. Ainda não
                existem.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ #perguntas (claro) ============ */}
      <section id="perguntas" className="fold-light relative scroll-mt-20 overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--ink)" />
        <div className="container-site relative section-padding max-w-3xl">
          <Reveal>
            <p className="eyebrow mb-4">Perguntas frequentes</p>
            <h2 className="headline-section mb-10">
              O que parceiros e clientes perguntam primeiro.
            </h2>
          </Reveal>
          <FaqList items={FAQ_TXT} />
        </div>
      </section>

      {/* ============ CTA final (roxo profundo) ============ */}
      <section className="relative overflow-hidden bg-roxo-700">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--paper)" />
        <div className="container-site relative section-padding text-center">
          <div
            className="absolute left-1/2 top-4 h-72 w-72 -translate-x-1/2 rounded-full bg-amarelo/20 blur-[120px]"
            aria-hidden
          />
          <Reveal>
            <h2 className="headline-section relative mx-auto max-w-3xl">
              Vamos colocar mais talento amazônida para{" "}
              <span className="text-amarelo">trabalhar</span>.
            </h2>
            <div className="relative mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href={PLATAFORMA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary whitespace-nowrap"
              >
                Acessar a plataforma <ArrowRight size={16} />
              </a>
              <Link href="/agencia" className="btn btn-secondary whitespace-nowrap">
                Contratar uma campanha
              </Link>
              <a href={wa("institucional")} className="btn btn-secondary whitespace-nowrap">
                Propor uma parceria
              </a>
            </div>
            <p className="relative mt-5 font-mono text-xs text-cinza-ink">
              Atendimento humano, pelo WhatsApp.
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
