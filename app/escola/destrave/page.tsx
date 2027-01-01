import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";

export const metadata: Metadata = {
  title: "Destrave | Escola Ousadia",
  robots: { index: false, follow: true },
  alternates: { canonical: "/escola" },
};

/**
 * A Destrave (Online e Imersão de 30 e 31/01/2027) saiu do site em 01/01/2027,
 * a pedido do usuário. O endereço continua respondendo pra quem tem o link
 * antigo e manda pra página da Escola.
 */
export default function DestraveEncerradoPage() {
  return (
    <>
      <meta httpEquiv="refresh" content="0; url=/escola/" />
      <PageHero
        eyebrow="Escola Ousadia"
        motif="river"
        title="A Destrave não está com turma aberta"
        lead="Veja os cursos com turma aberta na Escola Ousadia."
      >
        <Link href="/escola" className="btn btn-primary">
          Ver os cursos da Escola <ArrowRight size={16} />
        </Link>
      </PageHero>
    </>
  );
}
