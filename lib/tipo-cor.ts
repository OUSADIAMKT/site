import type { PostTipo } from "@/lib/posts";

/**
 * Cor da tag de cada tipo de conteúdo (listagem, página do post e "Continue
 * lendo"). Case é sempre verde (`floresta`). Arquivo à parte para o componente
 * de cliente não puxar o conteúdo compilado dos posts.
 */
export const COR_TIPO: Record<PostTipo, string> = {
  Artigo: "text-rio",
  Podcast: "text-amarelo",
  Case: "text-floresta",
};
