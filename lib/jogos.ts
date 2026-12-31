/**
 * Jogos da Ousadia, na ordem em que aparecem em `/jogos`.
 *
 * Para publicar um jogo novo:
 * 1. crie a pasta `public/jogos/<Pasta>/` com o `index.html` do jogo e uma
 *    imagem `og.jpg` (1200 x 630), usada no card e na prévia do WhatsApp;
 * 2. acrescente um item nesta lista.
 */
export type Jogo = {
  nome: string;
  /** Nome exato da pasta em `public/jogos/` (maiúsculas contam no servidor). */
  pasta: string;
  /** Imagem do card, quando não é a `og.jpg` (nome novo a cada arte: o servidor guarda por um ano). */
  capa?: string;
  descricao: string;
  etiquetas: string[];
  /** ID do trailer no YouTube (o trecho depois de `v=`). Com ele, o card ganha o botão "Trailer". */
  trailer?: string;
  /** O trailer foi gravado em pé (9:16). */
  trailerVertical?: boolean;
  /** ID do tutorial no YouTube, gravado deitado (16:9). Com ele, o card ganha o botão "Tutorial". */
  tutorial?: string;
};

export const JOGOS: Jogo[] = [
  {
    nome: "Clube Kalhambeque Maluco",
    pasta: "Kalhambeque",
    capa: "capa-34.jpg",
    descricao:
      "Corrida em pistas da Amazônia, com nitro, armas e oficina. Dispute uma temporada inteira contra os robôs ou chame até 10 pessoas.",
    etiquetas: ["Corrida", "1 a 10 pessoas", "Celular e computador"],
    trailer: "MRMUnK_ebY8",
    trailerVertical: true,
    tutorial: "KKQrrBJrlog",
  },
  {
    nome: "Égua da Tacada!",
    pasta: "Egua-da-Tacada",
    descricao:
      "Golfe maluco nos rios Tapajós, Xingu e Amazonas. São 27 campos e 20 personagens, em jogo curto, normal, longo ou completo. Contra os robôs, no mesmo celular ou em sala online.",
    etiquetas: ["Golfe", "1 a 4 pessoas", "Celular e computador"],
  },
  {
    nome: "Banco Verde",
    pasta: "Banco-Verde",
    descricao:
      "O banco da sustentabilidade: tabuleiro de negócios na Amazônia. Compre, dispute leilões, negocie e transforme a banca em point. Contra os robôs, no mesmo celular ou em sala online.",
    etiquetas: ["Tabuleiro", "1 a 8 pessoas", "Celular e computador"],
  },
  {
    nome: "SOS Banzeiro",
    pasta: "SOS-Banzeiro",
    descricao:
      "Aventura em mundo aberto no Xingu. Pilote o barco com a Jaci ou pedale por Altamira com o Cauã, faça escolhas e enfrente a seca e a fumaça. A gente só colhe o que planta. Versão de teste.",
    etiquetas: ["Aventura", "1 pessoa", "Celular e computador"],
  },
  {
    nome: "Arena Amazônia: o Guardião da Floresta",
    pasta: "Pixel-Fighter",
    capa: "capa-8.jpg",
    trailer: "u9-HdX7WY-k",
    tutorial: "d3ZE8Z0WzqI",
    descricao:
      "A floresta está queimando e alguém precisa defender. Na Jornada, cada lutador tem a sua história: enfrente o Garimpeiro, o Madeireiro e um gigante que ninguém esperava. São 15 lutadores, com Boto, Saci, Curupira, Matinta e Boitatá. Tem dupla, torneio, X1 e torneio online com até 8 pessoas, além de escolinha para as crianças. É o antigo Pixel Fighter, de cara nova. Versão de teste.",
    etiquetas: ["Luta", "1 a 8 pessoas", "Online"],
  },
];

export const urlDoJogo = (j: Jogo) => `/jogos/${j.pasta}/`;
