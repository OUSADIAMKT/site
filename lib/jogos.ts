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
  descricao: string;
  etiquetas: string[];
};

export const JOGOS: Jogo[] = [
  {
    nome: "Kalhambeque",
    pasta: "Kalhambeque",
    descricao:
      "Corrida em pistas da Amazônia, com turbo, armas e oficina. Dispute uma temporada inteira contra os robôs ou chame até 8 pessoas.",
    etiquetas: ["Corrida", "1 a 8 pessoas", "Celular e computador"],
  },
  {
    nome: "Égua da Tacada!",
    pasta: "Egua-da-Tacada",
    descricao:
      "Golfe maluco na Amazônia. Tem vento, chuva, boto, macaco e até a boiúna mexendo na sua bola. São 3 ou 10 fases, contra os robôs, no mesmo celular ou em sala online.",
    etiquetas: ["Golfe", "1 a 4 pessoas", "Celular e computador"],
  },
];

export const urlDoJogo = (j: Jogo) => `/jogos/${j.pasta}/`;
