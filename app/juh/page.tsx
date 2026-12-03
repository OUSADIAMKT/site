import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { Leaf, Paddle, Canoe, RiverLines, Tree, GrafismoDiamonds } from "@/components/ui/Motifs";
import { SITE } from "@/lib/site";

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
 * dela em 01/12/2026). Layout inspirado numa referência que ela mandou
 * (perfil + bio à esquerda, cards dos produtos à direita no computador,
 * empilhado no celular). Sem nada da Ousadia (header/footer/WhatsApp
 * global somem aqui — ver `components/layout/{Header,Footer,WhatsAppFloat}`):
 * só os links da própria Juh.
 *
 * Fundo creme (#F0DDC7, amostrado do próprio Manual de Identidade Visual
 * "Juliana Araújo — Amazônia Tropical" — ajuste de 02/12/2026, a Juh não
 * gostou do verde). Cada card usa a cor oficial do produto (seção 06 do
 * manual) como pílula + botão, e um grafismo em traço único (os mesmos
 * motivos amazônicos do resto do site — folha, remo, canoa, rio — não uma
 * foto) bem discreto no canto, diferente por produto.
 */

/** Redes da própria Juh (não as da Ousadia, em `lib/site.ts`). */
const REDES_JUH = [
  {
    rede: "instagram" as const,
    href: "https://instagram.com/juh.arauju",
    label: "Instagram de Juliana Araújo",
  },
  {
    rede: "tiktok" as const,
    href: "https://www.tiktok.com/@juh.arauju",
    label: "TikTok de Juliana Araújo",
  },
  {
    rede: "youtube" as const,
    href: "https://youtube.com/@juh.arauju",
    label: "YouTube de Juliana Araújo",
  },
];

const LINKS = [
  {
    href: "/mentoria-viver-do-digital",
    eyebrow: "Mentoria em Turma",
    t: "Transforme sua história em oportunidades",
    d: "6 encontros ao vivo: do zero ao primeiro contrato com marca.",
    cor: "#B5551F", // laranja queimado — texto legível sobre o amarelo claro do card
    corClara: "#FFF6D6", // amarelo tucumã, bem clareado
    Motivo: Leaf,
  },
  {
    href: "/analise-de-portfolio-e-abordagem",
    eyebrow: "Análise de Portfólio",
    t: "O Método MAPA",
    d: "Pra encontrar e abordar marcas, mais o que seu portfólio precisa ter.",
    cor: "#B8480C", // laranja urucum escurecido — texto legível
    corClara: "#FFE4D2",
    Motivo: Paddle,
  },
  {
    href: "/template-portfolio-ugc",
    eyebrow: "Template Portfólio UGC",
    t: "Seu portfólio pronto no Canva",
    d: "13 templates prontos pra montar seu portfólio de UGC Creator.",
    cor: "#6B2A9B", // roxo flor escurecido — texto legível
    corClara: "#F0DFFA",
    Motivo: RiverLines,
  },
  {
    href: "/portfolio-profissional-ia",
    eyebrow: "Portfólio Profissional com IA",
    t: "Um site feito pra você",
    d: "Não é um template pra preencher: um site de portfólio sob medida.",
    cor: "#B0225F", // rosa vitória-régia escurecido — texto legível
    corClara: "#FFE1EE",
    Motivo: Canoe,
  },
  {
    href: "https://ousadiamkt.github.io/ugc/portfolio/",
    externo: true,
    eyebrow: "Meu Portfólio",
    t: "Veja meu trabalho como influencer",
    d: "Os vídeos, marcas e resultados que já entreguei — direto no portfólio.",
    cor: "#0E7A7A", // turquesa amazônica escurecida — texto legível
    corClara: "#DFF5F5",
    Motivo: Tree,
    full: true,
  },
];

function LinkCard({ l, i }: { l: (typeof LINKS)[number]; i: number }) {
  const externo = "externo" in l && l.externo;
  const full = "full" in l && l.full;

  return (
    <Reveal delay={0.1 + i * 0.06} className={full ? "sm:col-span-2" : ""}>
      <a
        href={l.href}
        target={externo ? "_blank" : undefined}
        rel={externo ? "noopener noreferrer" : undefined}
        className="group relative flex h-full flex-col gap-4 overflow-hidden rounded-3xl p-5 shadow-[0_18px_40px_rgba(0,0,0,.25)] transition hover:-translate-y-1"
        style={{ backgroundColor: l.corClara }}
      >
        {/* Grafismo amazônico em traço, discreto e inclinado no canto — um
            diferente por produto (ajuste de 02/12/2026: a foto vibrante da
            primeira versão ficou chamativa demais). */}
        <l.Motivo
          className="motif -right-6 -top-6 size-20 rotate-[18deg] opacity-[0.16]! sm:size-24"
          style={{ color: l.cor }}
        />
        <div className="relative flex-1">
          <span
            className="inline-block rounded-full border bg-white/70 px-3 py-1 font-mono text-[0.65rem] font-semibold uppercase tracking-wide backdrop-blur-sm"
            style={{ borderColor: l.cor, color: l.cor }}
          >
            {l.eyebrow}
          </span>
          <p
            className="font-display mt-3 max-w-[85%] text-base leading-snug"
            style={{ color: l.cor }}
          >
            {l.t}
          </p>
          <p className="mt-1.5 max-w-[90%] text-sm text-[#3a2f1f]/80">{l.d}</p>
          <span
            className="relative mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-mono text-xs font-semibold text-white transition group-hover:gap-2.5"
            style={{ backgroundColor: l.cor }}
          >
            {externo ? "Ver portfólio" : "Ver mais"}{" "}
            {externo ? <ExternalLink size={14} /> : <ArrowRight size={14} />}
          </span>
        </div>
      </a>
    </Reveal>
  );
}

export default function JuhLinksPage() {
  return (
    <div
      className="relative min-h-screen overflow-hidden"
      style={{ backgroundColor: "#F0DDC7" }}
    >
      {/* Grafismos de fundo na área creme — rio, barco, folha, remo, losangos
          (os mesmos motivos amazônicos do resto do site), bem discretos
          (pedido de 02/12/2026: a página estava "vazia demais"). Sem
          tacacá — ainda não existe esse grafismo no site; posso desenhar um
          se a Juh quiser. */}
      <RiverLines className="motif absolute left-0 top-[28%] w-full text-[#063D20] opacity-[0.07]" />
      <Canoe
        className="motif absolute -left-10 bottom-16 w-72 -rotate-6 text-[#063D20] opacity-[0.08] sm:w-96"
      />
      <Paddle
        className="motif absolute -right-4 top-10 w-24 rotate-[20deg] text-[#063D20] opacity-[0.1] sm:w-32"
      />
      <Leaf
        className="motif absolute bottom-24 right-[8%] w-20 rotate-12 text-[#063D20] opacity-[0.1] sm:w-28"
      />
      <GrafismoDiamonds
        color="#063D20"
        className="motif absolute inset-x-0 bottom-0 h-40 opacity-[0.05]"
      />

      <div className="container-site relative py-14 lg:py-20">
        <div className="lg:grid lg:grid-cols-[.85fr_1.3fr] lg:items-start lg:gap-16">
          {/* Perfil */}
          <div className="flex flex-col items-center text-center lg:sticky lg:top-20">
            <Reveal>
              <Image
                src="/mapa-do-ugc/juh-avatar.webp"
                alt="Juliana Araújo"
                width={900}
                height={900}
                priority
                className="size-32 rounded-full border-2 border-[#063D20] object-cover shadow-[0_14px_34px_rgba(0,0,0,.25)] sm:size-40"
              />
            </Reveal>
            <Reveal delay={0.05}>
              <h1 className="font-display mt-6 text-3xl text-[#063D20] sm:text-4xl">
                Juliana Araújo
              </h1>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="mt-3 max-w-xs text-sm text-[#5a4a35]">
                Atriz, Creator e Mentora na Amazônia. Transformo histórias
                em oportunidades.
              </p>
            </Reveal>
            <Reveal delay={0.12}>
              <div className="mt-6 flex items-center gap-3">
                {REDES_JUH.map((r) => (
                  <a
                    key={r.rede}
                    href={r.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={r.label}
                    className="flex size-10 items-center justify-center rounded-full bg-[#063D20]/8 text-[#063D20] transition hover:bg-[#063D20]/15"
                  >
                    <SocialIcon rede={r.rede} size={18} />
                  </a>
                ))}
              </div>
            </Reveal>
          </div>

          {/* Produtos */}
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:mt-0">
            {LINKS.map((l, i) => (
              <LinkCard key={l.href} l={l} i={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
