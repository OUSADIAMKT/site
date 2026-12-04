/**
 * Fonte única dos números públicos da Ousadia (copy 5.0, seção 13).
 *
 * Regra: todo número tem recorte (o quê, quantos, quando, de onde). Número
 * `suspenso` fica aqui só para registro: `numerosLiberados()` nunca o devolve,
 * então ele não chega à tela por engano. Para liberar um número, confira o
 * registro, preencha o recorte e troque a situação. Nunca use estimativa.
 */

export type Numero = {
  id: string;
  valor: string;
  rotulo: string;
  /** O quê, quando, de onde. Vai para a nota de recorte quando o número aparece. */
  recorte: string;
  situacao: "liberado" | "suspenso";
};

export const FONTE_REGISTRO = "Registro interno da OUSADIA, base 2026.";

export const NUMEROS: Numero[] = [
  {
    id: "formados-2-anos",
    valor: "200+",
    rotulo: "jovens formados pela OUSADIA nos últimos dois anos",
    recorte: "Formação da agência-escola, turmas presenciais e online.",
    situacao: "liberado",
  },
  {
    id: "marcas-atendidas",
    valor: "80+",
    rotulo: "marcas e instituições que já contrataram nosso conteúdo",
    recorte: "Atendimento da agência desde 2020.",
    situacao: "liberado",
  },
  {
    id: "trilha-ugc-ativos",
    valor: "~30",
    rotulo: "creators ativos na trilha de UGC",
    recorte: "Trilha de UGC da Creators da Amazônia.",
    situacao: "liberado",
  },
  {
    id: "trilha-ugc-renda",
    valor: "10",
    rotulo: "desses creators já receberam por trabalho com negócios locais",
    recorte: "Trilha de UGC da Creators da Amazônia, 2026.",
    situacao: "liberado",
  },
  {
    id: "impactados-desde-2020",
    valor: "500+",
    rotulo: "pessoas impactadas desde 2020",
    recorte: "Pessoas impactadas pela OUSADIA desde 2020. Número informado pela direção em 03/12/2026.",
    situacao: "liberado",
  },
  // Suspensos até a reconciliação (plano de evidências). Não reativar sem registro.
  { id: "formados-desde-2020", valor: "500", rotulo: "alunos formados desde 2020", recorte: "", situacao: "suspenso" },
  { id: "mulheres", valor: "70%", rotulo: "mulheres entre os alunos", recorte: "", situacao: "suspenso" },
  { id: "impactados", valor: "1.000", rotulo: "pessoas impactadas", recorte: "", situacao: "suspenso" },
  { id: "beneficiarios", valor: "50", rotulo: "beneficiários diretos", recorte: "", situacao: "suspenso" },
  { id: "social-media-eventos", valor: "12+", rotulo: "jovens em social media de eventos", recorte: "", situacao: "suspenso" },
];

export function numerosLiberados(ids?: string[]): Numero[] {
  const liberados = NUMEROS.filter((n) => n.situacao === "liberado");
  if (!ids) return liberados;
  return ids
    .map((id) => liberados.find((n) => n.id === id))
    .filter((n): n is Numero => Boolean(n));
}
