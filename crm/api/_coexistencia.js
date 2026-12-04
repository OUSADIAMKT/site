// Coexistência: o mesmo número roda no aplicativo WhatsApp Business do celular
// e na Cloud API (o CRM).
//
// O que muda para o CRM: a equipe passa a responder PELO CELULAR, e a Meta avisa
// cada mensagem enviada de lá no campo `smb_message_echoes` do webhook. Sem
// tratar esse campo acontecem duas coisas ruins:
//   1. a resposta da equipe some do painel (a conversa fica pela metade);
//   2. a IA, sem saber que um humano entrou, responde por cima dele.
//
// Então, cada eco: grava a mensagem como saída e põe a conversa em modo
// humano. A devolução para a IA é a que já existe (`soltarSeInativa`, após
// INATIVIDADE_MIN sem mensagem), igual a quem assumiu pelo painel.

import { abrirConversa, gravarMensagem } from "./_db.js";
import { atenderAgora } from "./_fila.js";

const MOTIVO = "Equipe respondeu pelo celular (WhatsApp Business).";

// Texto da mensagem enviada do celular. Mídia ainda não é baixada: fica a
// marca do tipo, que já diz à equipe que ali houve um arquivo.
export function textoDoEco(eco) {
  if (eco.type === "text") return eco.text?.body || "";
  const legenda = eco[eco.type]?.caption;
  return legenda ? `[${eco.type}] ${legenda}` : `[${eco.type || "mensagem"} enviado pelo celular]`;
}

/**
 * @param sb      cliente do banco (para checar repetição)
 * @param tenant  o que `carregarTenant` devolve para o número
 * @param ecos    `value.message_echoes` do webhook
 */
export async function tratarEcos(sb, tenant, ecos = []) {
  for (const eco of ecos) {
    const cliente = String(eco.to || "").replace(/\D/g, "");
    if (!eco.id || !cliente) continue;

    // A Meta reenvia o que não confirmamos a tempo.
    const { data: jaVisto } = await sb.from("mensagens")
      .select("id").eq("wa_message_id", eco.id).maybeSingle();
    if (jaVisto) continue;

    const conversa = await abrirConversa({
      clienteId: tenant.cliente.id,
      canal: "whatsapp",
      contato: cliente,
    });

    // Quem escreveu pelo celular é uma pessoa: a IA sai de cena. Já estando em
    // modo humano (alguém assumiu pelo painel), `atenderAgora` não mexe.
    await atenderAgora(conversa.id, null, MOTIVO, "celular");

    await gravarMensagem(
      conversa.id, "assistant", [{ type: "text", text: textoDoEco(eco) }], eco.id,
      { direcao: "saida", tipo: "texto", status: "enviada" },
    );
  }
}
