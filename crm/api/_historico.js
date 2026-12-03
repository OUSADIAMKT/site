// Coexistência, parte 2: o que a Meta entrega UMA VEZ, quando o número é
// conectado.
//
//   history              as conversas antigas do aplicativo do celular, em
//                        blocos (fases: 0 = último dia, 1 = até 90 dias,
//                        2 = até 180 dias);
//   smb_app_state_sync   a agenda de contatos do celular.
//
// Regras: histórico NÃO responde nada (a IA nunca fala sobre mensagem antiga),
// NÃO cria negócio no funil (seriam centenas de leads falsos de uma vez) e
// mantém a data original de cada mensagem. A conversa só fica "recente" se a
// última mensagem dela for recente de verdade.

import { paraE164, variantesE164 } from "./_telefone.js";
import { textoDoEco } from "./_coexistencia.js";

const STATUS = { SENT: "enviada", DELIVERED: "entregue", READ: "lida", PLAYED: "lida", ERROR: "falhou" };

const digitos = (v) => String(v || "").replace(/\D/g, "");
const quando = (ts) => (ts ? new Date(Number(ts) * 1000).toISOString() : new Date().toISOString());

async function conversaDe(sb, clienteId, contato, ultimaEm, nome) {
  const { data: existente } = await sb.from("conversas").select("id, ultima_em")
    .eq("cliente_id", clienteId).eq("canal", "whatsapp").eq("contato", contato).maybeSingle();
  if (existente) {
    // Só avança a data; nunca recua uma conversa que já teve mensagem mais nova.
    if (ultimaEm > existente.ultima_em) {
      await sb.from("conversas").update({ ultima_em: ultimaEm }).eq("id", existente.id);
    }
    return existente.id;
  }
  const { data, error } = await sb.from("conversas").insert({
    cliente_id: clienteId, canal: "whatsapp", contato, telefone: contato,
    nome_contato: nome || null, ultima_em: ultimaEm, criado_em: ultimaEm,
  }).select("id").single();
  if (error) throw new Error(`histórico: abrir conversa: ${error.message}`);
  return data.id;
}

/** @param blocos `value.history` do webhook */
export async function tratarHistorico(sb, tenant, blocos = []) {
  const clienteId = tenant.cliente.id;
  const resumo = { conversas: 0, mensagens: 0, repetidas: 0 };

  for (const bloco of blocos) {
    // O dono do número pode recusar o compartilhamento do histórico.
    if (bloco.errors?.length) {
      console.warn(`[historico] a Meta não enviou histórico: ${bloco.errors.map((e) => e.title || e.code).join("; ")}`);
      continue;
    }

    for (const fio of bloco.threads || []) {
      const contato = digitos(fio.id);
      const mensagens = (fio.messages || []).filter((m) => m.id);
      if (!contato || !mensagens.length) continue;

      const { data: ja } = await sb.from("mensagens").select("wa_message_id")
        .in("wa_message_id", mensagens.map((m) => m.id));
      const conhecidas = new Set((ja || []).map((l) => l.wa_message_id));
      const novas = mensagens.filter((m) => !conhecidas.has(m.id));
      resumo.repetidas += mensagens.length - novas.length;
      if (!novas.length) continue;

      const ultima = novas.map((m) => quando(m.timestamp)).sort().at(-1);
      const conversaId = await conversaDe(sb, clienteId, contato, ultima);

      const linhas = novas.map((m) => {
        const entrada = digitos(m.from) === contato;
        return {
          conversa_id: conversaId,
          papel: entrada ? "user" : "assistant",
          conteudo: [{ type: "text", text: textoDoEco(m) }],
          wa_message_id: m.id,
          direcao: entrada ? "entrada" : "saida",
          tipo: "texto",
          status: entrada ? null : (STATUS[m.history_context?.status] || null),
          criado_em: quando(m.timestamp),
        };
      });
      const { error } = await sb.from("mensagens").insert(linhas);
      if (error) throw new Error(`histórico: gravar mensagens: ${error.message}`);
      resumo.conversas += 1;
      resumo.mensagens += linhas.length;
    }
  }
  return resumo;
}

/** @param estados `value.state_sync` do webhook */
export async function tratarContatosDoCelular(sb, tenant, estados = []) {
  const clienteId = tenant.cliente.id;
  let criados = 0;

  for (const e of estados) {
    if (e.type !== "contact" || e.action === "remove") continue;
    const bruto = e.contact?.phone_number;
    const telefone = paraE164(bruto) || (digitos(bruto) ? `+${digitos(bruto)}` : null);
    if (!telefone) continue;
    const nome = (e.contact?.full_name || e.contact?.first_name || "").trim().slice(0, 120) || null;

    const formas = variantesE164(bruto);
    const { data: existente } = await sb.from("contatos").select("id, nome")
      .eq("cliente_id", clienteId).in("telefone_e164", formas.length ? formas : [telefone]).maybeSingle();
    if (existente) {
      if (!existente.nome && nome) await sb.from("contatos").update({ nome }).eq("id", existente.id);
      continue;
    }
    const { error } = await sb.from("contatos").insert({
      cliente_id: clienteId, telefone_e164: telefone, nome, origem: "importado", canal: "whatsapp",
    });
    if (error) throw new Error(`contatos do celular: ${error.message}`);
    criados += 1;
  }
  return { criados };
}
