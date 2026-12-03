import type { EstagioTipo } from "@/components/ui/Estagio";

/**
 * As ofertas nomeadas da copy 5.0 (seção 3). Fonte única para a home e a
 * /agencia.
 *
 * `publicada: false` = o nome e o escopo ainda não foram conferidos (pendência
 * P1, ver docs/ofertas-levantamento.md). Enquanto for false, as páginas usam
 * o texto genérico ("Pedir uma proposta") e não mostram o nome da oferta.
 */

export type Oferta = {
  id: "squad" | "origem" | "cobertura" | "turma-patrocinada" | "conexao-direta";
  nome: string;
  /** Uma linha: o que é. */
  resumo: string;
  /** Texto do card (copy 5.0, /agencia). */
  texto: string;
  paraQuem: string;
  estagio: EstagioTipo;
  principal?: boolean;
  /** Contexto de WhatsApp de lib/site.ts. */
  wa: "squad" | "origem" | "campanha" | "patrocinio";
  publicada: boolean;
};

export const OFERTAS: Oferta[] = [
  {
    id: "squad",
    nome: "Squad Mensal",
    resumo: "Equipe de creators cuidando do conteúdo do mês.",
    texto:
      "Uma equipe cuidando do seu conteúdo todo mês: planejamento, roteiro, gravação, edição, revisão da Ousadia e relatório. Escopo de peças definido em proposta.",
    paraQuem: "Marca ou negócio que publica sempre e quer que o creator aprenda a marca.",
    estagio: "operacao",
    principal: true,
    wa: "squad",
    publicada: false,
  },
  {
    id: "origem",
    nome: "Origem",
    resumo: "Conteúdo gravado onde o produto nasce.",
    texto:
      "A gente sobe a cadeia e grava onde o produto nasce: colheita, beneficiamento, quem faz. Pacote de peças de origem, com direitos de uso contratados.",
    paraQuem: "Cooperativa, bionegócio e marca que vende procedência.",
    estagio: "operacao",
    wa: "origem",
    publicada: false,
  },
  {
    id: "cobertura",
    nome: "Cobertura",
    resumo: "Evento, feira, expedição, lançamento.",
    texto:
      "Evento, feira, expedição, lançamento. Equipe no local, cortes prontos para rede e material para arquivo.",
    paraQuem: "Instituição, poder público, evento.",
    estagio: "operacao",
    wa: "campanha",
    publicada: false,
  },
  {
    id: "turma-patrocinada",
    nome: "Turma Patrocinada",
    resumo: "Formação financiada por terceiro, com relatório de renda.",
    texto:
      "Sua organização financia a formação de jovens de um município da Amazônia. A OUSADIA forma, coloca em campanha real e registra o que aconteceu depois.",
    paraQuem: "Instituto, fundação, marca com meta social.",
    estagio: "construcao",
    wa: "patrocinio",
    publicada: false,
  },
  {
    id: "conexao-direta",
    nome: "Conexão direta",
    resumo: "Contratar talento sem passar pela agência.",
    texto:
      "A plataforma te aproxima do talento. Negociação e pagamento direto entre as partes.",
    paraQuem: "Quem quer testar contratar direto.",
    estagio: "teste",
    wa: "campanha",
    publicada: true,
  },
];

export const FRASE_OFERTAS = "Começa com um projeto. Se funcionar, vira squad.";

export function ofertasAgencia(): Oferta[] {
  return OFERTAS.filter(
    (o) => ["squad", "origem", "cobertura"].includes(o.id) && o.publicada,
  );
}

/**
 * Enquanto as ofertas não têm escopo conferido (P1), home e /agencia descrevem
 * o trabalho sem nome de pacote.
 */
export const CONTRATAR_GENERICO = [
  {
    t: "Conteúdo todo mês.",
    d: "Uma equipe de creators cuidando do seu conteúdo: roteiro, gravação, revisão nossa e relatório. O creator aprende a sua marca.",
  },
  {
    t: "Gravação onde o produto nasce.",
    d: "A gente sobe a cadeia e grava a colheita, a cooperativa, o beneficiamento. Para quem vende origem e precisa provar.",
  },
  {
    t: "Cobertura de evento.",
    d: "Evento, feira, expedição, lançamento. Equipe no local e cortes prontos para rede.",
  },
];
