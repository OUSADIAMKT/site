import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { PageHero } from "@/components/sections/PageHero";
import { Estagio } from "@/components/ui/Estagio";
import { wa } from "@/lib/site";
import { FONTE_REGISTRO, numerosLiberados } from "@/lib/numeros";

/**
 * /impacto (copy 5.0, seção 8; plano, Etapa 5).
 *
 * Fora de propósito: o bloco #fontes (nenhuma fonte externa foi conferida
 * ainda) e os números suspensos (50 beneficiários, 12+ em eventos e os do
 * histórico de 2020). Nunca inferir que os 200 formados tiveram renda.
 */

export const metadata: Metadata = {
  alternates: { canonical: "/impacto" },
  title: "Impacto e transparência | Creators da Amazônia, OUSADIA",
  description:
    "Indicadores de formação e de trabalho remunerado, método de medição e o Registro de Renda da Creators da Amazônia.",
};

const CAMPOS_REGISTRO = [
  "Trilha concluída",
  "Job fechado",
  "Quem contratou",
  "Valor recebido pelo creator",
  "Município",
  "Comprovação",
];

const TEORIA = [
  {
    etapa: "Atividade",
    d: "Formação técnica e de soft skill, prática com briefing real, conexão com cliente.",
  },
  { etapa: "Entrega", d: "Jovem formado, portfólio montado, oportunidade aberta." },
  {
    etapa: "Resultado",
    d: "Primeiro trabalho pago, renda recebida, contratação repetida, autonomia.",
  },
  {
    etapa: "Contribuição de longo prazo",
    d: "Inclusão produtiva, economia local mais forte, acesso a mercado para a sociobiodiversidade.",
  },
];

const INDICADORES = [
  {
    nome: "Formação concluída",
    def: "Pessoas únicas que cumprem o critério de conclusão da trilha.",
    situacao: "Consolidando registro",
  },
  {
    nome: "Primeiro trabalho pago",
    def: "Pessoas únicas com primeira contratação documentada após a trilha.",
    situacao: "Padronizando coleta",
  },
  {
    nome: "Renda gerada",
    def: "Soma dos valores recebidos por creators em jobs identificados.",
    situacao: "Consolidando comprovante",
  },
  {
    nome: "Repetição",
    def: "Creators com dois ou mais jobs pagos no período.",
    situacao: "A implementar",
  },
  {
    nome: "Clientes da sociobiodiversidade",
    def: "Organizações classificadas por critério de cadeia, com contratação documentada.",
    situacao: "Classificação a implementar",
  },
  {
    nome: "Perfil de inclusão",
    def: "Perfil agregado dos participantes, coleta voluntária.",
    situacao: "Padronizando coleta",
  },
];

const ODS = [
  { n: 4, nome: "Educação de qualidade", cor: "#C5192D" },
  { n: 8, nome: "Trabalho decente e crescimento econômico", cor: "#A21942" },
  { n: 10, nome: "Redução das desigualdades", cor: "#DD1367" },
  { n: 5, nome: "Igualdade de gênero", cor: "#FF3A21" },
];

export default function ImpactoPage() {
  const historico = numerosLiberados(["formados-2-anos", "marcas-atendidas"]);
  const validacao = numerosLiberados(["trilha-ugc-ativos", "trilha-ugc-renda"]);

  return (
    <>
      <PageHero
        eyebrow="Impacto e transparência"
        motif="leaf"
        title={
          <>
            A gente mede uma coisa:{" "}
            <span className="text-amarelo">dinheiro no bolso</span> de quem vive
            aqui.
          </>
        }
        lead="Formação é meio. O resultado que perseguimos é renda recebida por jovem amazônida, com atenção às barreiras que mulheres e pessoas em vulnerabilidade enfrentam para entrar no mercado."
      >
        <nav aria-label="Seções da página">
          <ul className="flex flex-wrap gap-2">
            {[
              ["#resultados", "Resultados"],
              ["#registro", "Registro de Renda"],
              ["#teoria-de-mudanca", "Teoria de mudança"],
              ["#metodologia", "Metodologia"],
              ["#compromissos", "Compromissos"],
              ["#ods", "ODS"],
            ].map(([href, label]) => (
              <li key={href}>
                <a
                  href={href}
                  className="inline-block rounded-full border border-white/15 px-3 py-1 font-mono text-[0.68rem] uppercase tracking-wider text-cinza-ink transition-colors hover:border-amarelo hover:text-amarelo"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      {/* ============ #resultados (claro) ============ */}
      <section id="resultados" className="fold-light relative scroll-mt-20 overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--ink)" />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">O que sabemos até aqui</p>
            <h2 className="headline-section max-w-3xl">
              Dois universos diferentes. Eles não se somam.
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {[
              { titulo: "Histórico da agência-escola", itens: historico },
              { titulo: "Validação da Creators da Amazônia", itens: validacao },
            ].map((bloco, i) => (
              <Reveal key={bloco.titulo} delay={i * 0.08}>
                <article className="card-surface h-full p-7">
                  <h3 className="font-mono text-xs uppercase tracking-widest text-[var(--floresta-deep)]">
                    {bloco.titulo}
                  </h3>
                  <dl className="mt-6 grid gap-6 sm:grid-cols-2">
                    {bloco.itens.map((n) => (
                      <div key={n.id}>
                        <dt className="font-display text-4xl font-bold text-[#241044]">{n.valor}</dt>
                        <dd className="text-body mt-1 text-sm">{n.rotulo}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.2}>
            <p className="text-body mt-10 max-w-3xl">
              São registros declarados pela própria organização. {FONTE_REGISTRO}{" "}
              Estamos estruturando a documentação e o acompanhamento ao longo do
              tempo para medir mudança de renda e repetição de trabalho.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ #registro (escuro) ============ */}
      <section id="registro" className="relative scroll-mt-20 overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--paper)" />
        <div className="container-site relative section-padding grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <Reveal>
            <div className="flex flex-wrap items-center gap-3">
              <p className="eyebrow">O Registro de Renda</p>
              <Estagio tipo="construcao" />
            </div>
            <h2 className="headline-section mt-4">
              Para cada job, a gente anota seis coisas.
            </h2>
            <div className="text-body mt-6 space-y-4">
              <p>
                Hoje isso vive em planilha, mantida à mão. O próximo passo é o
                painel público por município: patrocinador, cliente e qualquer
                pessoa conferindo quanta renda a iniciativa colocou em cada
                cidade, sem expor ninguém.
              </p>
              <p className="font-semibold text-foreground">
                Dado individual de renda, documento e grupo pequeno
                identificável não vão para o ar. Nunca.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <ol className="grid gap-3 sm:grid-cols-2">
              {CAMPOS_REGISTRO.map((c, i) => (
                <li key={c} className="card-surface flex items-center gap-4 p-4">
                  <span className="font-display text-2xl text-amarelo">{i + 1}</span>
                  <span className="text-sm font-semibold">{c}</span>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      {/* ============ #teoria-de-mudanca (roxo) ============ */}
      <section id="teoria-de-mudanca" className="relative scroll-mt-20 overflow-hidden bg-roxo-700">
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">Como o impacto acontece</p>
            <h2 className="headline-section max-w-3xl">
              Da aula ao dinheiro recebido.
            </h2>
          </Reveal>
          <ol className="mt-12 grid gap-5 md:grid-cols-4">
            {TEORIA.map((t, i) => (
              <Reveal key={t.etapa} delay={i * 0.06}>
                <li className="h-full rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                  <p className="font-mono text-[0.65rem] uppercase tracking-widest text-amarelo">
                    {t.etapa}
                  </p>
                  <p className="text-body mt-3 text-sm">{t.d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
          <Reveal delay={0.25}>
            <p className="mt-10 max-w-3xl font-display text-xl">
              Quando o creator recebe, existe renda gerada. O que ainda não
              sabemos provar é se ela se repete e se muda a condição econômica
              dele ao longo do tempo. É isso que o registro vai responder.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ #metodologia (claro) ============ */}
      <section id="metodologia" className="fold-light relative scroll-mt-20 overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--roxo-700)" />
        <div className="container-site relative section-padding">
          <Reveal>
            <p className="eyebrow mb-4">O que medimos e em que pé está</p>
            <h2 className="headline-section max-w-3xl">Seis indicadores, cada um com a sua situação.</h2>
          </Reveal>
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#241044]/15 font-mono text-[0.65rem] uppercase tracking-widest text-[#6b6178]">
                  <th className="py-3 pr-4">Indicador</th>
                  <th className="py-3 pr-4">Definição</th>
                  <th className="py-3">Situação</th>
                </tr>
              </thead>
              <tbody>
                {INDICADORES.map((ind) => (
                  <tr key={ind.nome} className="border-b border-[#241044]/10 align-top">
                    <td className="py-4 pr-4 font-semibold text-[#241044]">{ind.nome}</td>
                    <td className="text-body py-4 pr-4">{ind.def}</td>
                    <td className="py-4 font-mono text-xs text-[var(--floresta-deep)]">{ind.situacao}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-body mt-6 text-sm">
            Período fechado, sem contagem dupla, sem exposição individual.
          </p>
        </div>
      </section>

      {/* ============ #compromissos + #ods (escuro) ============ */}
      <section className="relative overflow-hidden">
        <WaveDivider className="absolute inset-x-0 top-0 rotate-180" color="var(--paper)" />
        <div className="container-site relative section-padding grid gap-14 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <div id="compromissos" className="scroll-mt-24">
              <p className="eyebrow mb-4">Diversidade, território e trabalho</p>
              <h2 className="headline-section">O que a gente se compromete a fazer.</h2>
              <div className="text-body mt-6 space-y-4">
                <p>
                  Queremos ampliar o acesso de jovens à formação e ao trabalho,
                  com atenção a mulheres e a quem enfrenta mais barreira de
                  entrada. Nas turmas apoiadas, o critério de seleção é público
                  e pactuado com o parceiro.
                </p>
                <p>
                  Nas campanhas: remuneração acordada antes, consentimento de
                  imagem por escrito, respeito a quem aparece e à comunidade.
                  Isso vale para contrato, escolha de projeto e evolução da
                  plataforma.
                </p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div id="ods" className="scroll-mt-24">
              <p className="eyebrow mb-4">Objetivos de Desenvolvimento Sustentável</p>
              <h2 className="headline-section">Onde a nossa atuação se encaixa.</h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {ODS.map((o) => (
                  <li key={o.n} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <span
                      className="grid size-11 shrink-0 place-items-center rounded-lg font-display text-xl font-bold text-white"
                      style={{ background: o.cor }}
                      aria-hidden
                    >
                      {o.n}
                    </span>
                    <span className="text-sm">
                      <span className="font-mono text-[0.65rem] uppercase tracking-widest text-cinza-ink">
                        ODS {o.n}
                      </span>
                      <span className="block font-semibold">{o.nome}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-body mt-6 text-sm">
                Nossa atuação se relaciona principalmente aos ODS 4, 8 e 10. O
                foco em oportunidade para mulheres dialoga com o ODS 5. Isso
                declara nosso compromisso e nossa teoria de mudança. Não é
                certificação, nem cumprimento de meta da ONU, nem impacto
                ambiental auditado. A Ousadia não tem vínculo oficial com a ONU.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ CTA (roxo) ============ */}
      <section className="relative overflow-hidden bg-roxo-700">
        <div className="container-site relative section-padding text-center">
          <Reveal>
            <h2 className="headline-section mx-auto max-w-3xl">
              Quer somar a <span className="text-amarelo">essa conta</span>?
            </h2>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/creators-da-amazonia" className="btn btn-primary whitespace-nowrap">
                Conhecer o negócio <ArrowRight size={16} />
              </Link>
              <a href={wa("institucional")} className="btn btn-secondary whitespace-nowrap">
                Conversar sobre parceria
              </a>
              <Link href="/portfolio" className="btn btn-secondary whitespace-nowrap">
                Ver portfólio
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
