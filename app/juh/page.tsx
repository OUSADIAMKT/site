import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SITE, waAulaoUgc } from "@/lib/site";

export const metadata: Metadata = {
  title: "Juliana Araújo | Links",
  description:
    "Mentoria, templates e ferramentas da Juliana Araújo pra UGC Creators: tudo num lugar só.",
  alternates: { canonical: `${SITE.url}/juh` },
  robots: { index: false, follow: true },
};

/**
 * Página "link na bio" da Juh — junta os produtos num lugar só, pra quem
 * recebe o link não se perder navegando entre páginas separadas (pedido
 * dela em 01/12/2026). Fora do menu e fora do Google por enquanto.
 *
 * Cada card usa a cor oficial do produto (Manual de Identidade Visual
 * "Juliana Araújo — Amazônia Tropical", seção 06), só como um friso lateral,
 * sem precisar trocar o tema da página inteira.
 */

const LINKS = [
  {
    href: "/mentoria-viver-do-digital",
    t: "Mentoria em Turma",
    d: "6 encontros ao vivo: do zero ao primeiro contrato com marca.",
    cor: "#F2E600", // amarelo tucumã
  },
  {
    href: "/analise-de-portfolio-e-abordagem",
    t: "Análise de Portfólio e Abordagem",
    d: "O Método MAPA pra encontrar e abordar marcas, mais o que seu portfólio precisa ter.",
    cor: "#FF590D", // laranja urucum
  },
  {
    href: "/template-portfolio-ugc",
    t: "Template Portfólio UGC",
    d: "13 templates prontos no Canva pra montar seu portfólio.",
    cor: "#853BCB", // roxo flor
  },
  {
    href: "/portfolio-profissional-ia",
    t: "Portfólio Profissional com IA",
    d: "Um site de portfólio feito sob medida, não um template pra preencher.",
    cor: "#ED45B5", // rosa vitória-régia
  },
];

export default function JuhLinksPage() {
  const waHref = waAulaoUgc("Oi, Juh! Vim pela página de links e quero saber mais.");

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink-deep">
      <div className="absolute inset-0 grid-lines opacity-40" aria-hidden />
      <div
        className="absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-amarelo/15 blur-[120px]"
        aria-hidden
      />

      <div className="container-site relative flex min-h-screen flex-col items-center py-16">
        <Reveal>
          <Image
            src="/mapa-do-ugc/juh-perfil.webp"
            alt="Juliana Araújo"
            width={160}
            height={160}
            priority
            className="size-28 rounded-full border-2 border-amarelo object-cover shadow-[0_18px_40px_rgba(0,0,0,.45)] sm:size-36"
          />
        </Reveal>
        <Reveal delay={0.05}>
          <h1 className="font-display mt-6 text-2xl text-foreground sm:text-3xl">
            Juliana Araújo
          </h1>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="text-body mt-2 max-w-xs text-center text-sm">
            Atriz e Creator na Amazônia. Transformo histórias em
            oportunidades.
          </p>
        </Reveal>

        <div className="mt-10 flex w-full max-w-md flex-col gap-4">
          {LINKS.map((l, i) => (
            <Reveal key={l.href} delay={0.1 + i * 0.05}>
              <a
                href={l.href}
                className="card-surface group flex items-center gap-4 border-l-4 p-5 transition hover:-translate-y-0.5"
                style={{ borderLeftColor: l.cor }}
              >
                <div className="flex-1">
                  <p className="font-display text-base text-foreground">
                    {l.t}
                  </p>
                  <p className="text-body mt-1 text-sm">{l.d}</p>
                </div>
                <ArrowRight
                  size={18}
                  className="shrink-0 text-amarelo transition group-hover:translate-x-1"
                />
              </a>
            </Reveal>
          ))}

          <Reveal delay={0.1 + LINKS.length * 0.05}>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-2xl bg-floresta-deep/20 p-5 transition hover:bg-floresta-deep/30"
            >
              <div className="flex-1">
                <p className="font-display text-base text-foreground">
                  Falar com a Juh
                </p>
                <p className="text-body mt-1 text-sm">
                  Dúvidas antes de comprar? Chama no WhatsApp.
                </p>
              </div>
              <ArrowRight size={18} className="shrink-0 text-floresta-deep" />
            </a>
          </Reveal>
        </div>

        <Reveal delay={0.1 + (LINKS.length + 1) * 0.05}>
          <a
            href="https://instagram.com/juh.arauju"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-10 font-mono text-xs text-cinza-ink underline underline-offset-4"
          >
            @juh.arauju no Instagram
          </a>
        </Reveal>
      </div>
    </div>
  );
}
