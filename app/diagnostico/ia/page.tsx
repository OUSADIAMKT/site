import type { Metadata } from "next";
import { OG_IMAGEM, wa } from "@/lib/site";
import { PageHero } from "@/components/sections/PageHero";
import { QuizArea } from "@/components/diagnostico-area/QuizArea";
import { DIAGNOSTICO_IA } from "@/lib/diagnostico-ia";

export const metadata: Metadata = {
  title: "Diagnóstico de IA da Ousadia: qual é o nível de IA do seu negócio?",
  description:
    "10 perguntas, ~3 minutos, resultado na hora. Descubra o nível de IA do seu negócio (Descobridor, Explorador, Praticante ou Estrategista), receba prompts prontos pra sua área e veja o que resolver em cada encontro do curso de IA para Empreendedores.",
  alternates: { canonical: "/diagnostico/ia" },
  openGraph: {
    title: "Diagnóstico de IA da Ousadia",
    description:
      "Descubra o nível de IA do seu negócio, o que trava e por onde começar.",
    url: "/diagnostico/ia",
    images: OG_IMAGEM,
  },
};

export default function DiagnosticoIAPage() {
  return (
    <>
      <PageHero
        eyebrow="Diagnóstico de IA da Ousadia"
        motif="river"
        title={
          <>
            Qual é o nível de{" "}
            <span className="text-amarelo">IA</span> do seu negócio?
          </>
        }
        lead="Seu negócio, seus processos e o seu jeito de usar IA: 10 perguntas pra mostrar onde você está, o que fazer hoje e o que resolver primeiro. Sem julgamento, com direção."
      />

      <section className="relative overflow-hidden section-padding">
        <div className="container-site relative max-w-4xl">
          <QuizArea
            cfg={DIAGNOSTICO_IA}
            waHref={wa("escola", "Primeiros Passos de IA para Empreendedores")}
          />
        </div>
      </section>
    </>
  );
}
