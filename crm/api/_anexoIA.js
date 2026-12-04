// A IA lê foto e PDF que a pessoa manda no WhatsApp.
//
// Só o que o modelo entende de verdade: imagem (jpeg, png, gif, webp) e PDF.
// Áudio tem o caminho da transcrição; vídeo, figurinha, localização e outros
// documentos continuam indo para a equipe. O arquivo só vai para o modelo NA
// VEZ em que chega: o histórico guarda a descrição em texto, nunca o binário.

import { baixarMidia } from "./_wa.js";

const MB = 1024 * 1024;
const IMAGENS = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
const LIMITE = { image: 5 * MB, document: 10 * MB };

/** O anexo da mensagem, se a IA consegue ler. Senão, null. */
export function anexoLegivel(mensagem) {
  const dados = mensagem?.[mensagem?.type];
  if (!dados?.id) return null;
  if (mensagem.type === "image") {
    return { tipo: "image", id: dados.id, mime: dados.mime_type || null };
  }
  if (mensagem.type === "document") {
    const pdf = dados.mime_type === "application/pdf" || /\.pdf$/i.test(dados.filename || "");
    return pdf ? { tipo: "document", id: dados.id, mime: "application/pdf" } : null;
  }
  return null;
}

/**
 * Baixa o arquivo na Meta. Lança erro se for grande demais ou de tipo que o
 * modelo não lê: quem chama cai no caminho da equipe.
 */
export async function baixarParaIA(cliente, anexo, baixar = baixarMidia) {
  const { conteudo, mime } = await baixar(cliente, anexo.id);
  const tipoReal = String(mime || anexo.mime || "").split(";")[0].trim().toLowerCase();

  if (anexo.tipo === "image" && !IMAGENS.has(tipoReal)) throw new Error(`imagem de tipo ${tipoReal || "desconhecido"}`);
  if (anexo.tipo === "document" && tipoReal !== "application/pdf") throw new Error(`documento de tipo ${tipoReal || "desconhecido"}`);
  if (conteudo.length > LIMITE[anexo.tipo]) throw new Error(`arquivo de ${Math.round(conteudo.length / MB)} MB passa do limite`);

  return { tipo: anexo.tipo, mime: tipoReal, base64: conteudo.toString("base64") };
}

/** Os blocos que o modelo espera, na frente do texto da mensagem. */
export function blocosDosAnexos(anexos = []) {
  return anexos.map((a) => (a.tipo === "image"
    ? { type: "image", source: { type: "base64", media_type: a.mime, data: a.base64 } }
    : { type: "document", source: { type: "base64", media_type: "application/pdf", data: a.base64 } }));
}
