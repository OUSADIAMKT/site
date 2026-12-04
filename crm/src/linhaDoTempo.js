// A linha do tempo do contato: como cada tipo de evento vira uma frase.
//
// Os eventos vêm de `contato_linha_do_tempo` (banco/05-ltv.sql, seção 13) e de
// api/_ficha360.js (mensagens e atendimentos). O `detalhe` é o que o banco
// guardou, então nada aqui assume que um campo existe.

const NOME_PAPEL = { parceiro: "parceiro", cliente: "cliente", aluno: "aluno", ex_aluno: "ex-aluno", lead: "lead" };
const NOME_FINALIDADE = {
  marketing_whatsapp: "mensagens de marketing por WhatsApp",
  marketing_email: "e-mails de marketing",
  depoimento_publico: "usar o depoimento em público",
  uso_imagem: "usar imagem e voz",
  perfilamento_ia: "memória da IA sobre a pessoa",
};
const NOME_BASE = {
  consentimento: "consentimento", execucao_contrato: "execução de contrato",
  legitimo_interesse: "legítimo interesse", obrigacao_legal: "obrigação legal",
};
const NOME_MATRICULA = { ativa: "cursando", concluida: "concluiu", desistente: "desistiu", cancelada: "cancelada" };
const NOME_PEDIDO = { aberto: "aberto", pago: "pago", parcial: "parcial", cancelado: "cancelado", reembolsado: "reembolsado" };
const NOME_INDICACAO = { recebida: "recebida", em_negociacao: "em negociação", convertida: "virou venda", perdida: "perdida" };

const data = (iso) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" }) : "");
const dinheiro = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function hora(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${data(iso)} ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

export const ROTULO_TIPO = {
  mensagem: "Conversa", nota_interna: "Conversa", atendimento: "Atendimento", nota: "Nota", negocio: "Negócio",
  tarefa: "Tarefa", tarefa_concluida: "Tarefa", pedido: "Pedido", pagamento: "Pagamento", matricula: "Matrícula",
  matricula_concluida: "Matrícula", nps: "NPS", consentimento: "Consentimento", papel: "Jornada",
  indicacao: "Indicação", disparo: "Disparo",
};

export const FILTROS_DA_LINHA = [
  ["", "Tudo"],
  ["mensagem,nota_interna,atendimento", "Conversa"],
  ["negocio,nota,tarefa,tarefa_concluida", "Comercial"],
  ["pedido,pagamento,matricula,matricula_concluida,nps", "Compras e curso"],
  ["consentimento,papel,indicacao,disparo", "Relacionamento"],
];

const NOME_NEGOCIO = {
  criado: "Negócio criado", etapa: "Mudou de etapa", ganho: "Negócio ganho", perdido: "Negócio perdido",
  valor: "Valor alterado", ia: "Sugestão da IA aplicada",
};
const NOME_PAGAMENTO = { pagamento: "Pagamento", estorno: "Estorno", chargeback: "Chargeback" };

/** O que cada evento diz, em uma frase de gente. `detalhe` vem do banco, então nada aqui assume campo. */
export function descreverEvento(e) {
  const d = e.detalhe || {};
  switch (e.tipo) {
    case "mensagem": case "nota_interna": return d.texto || "";
    case "nota": return d.texto || "";
    case "atendimento":
      return [d.motivo && `motivo: ${d.motivo}`, d.encerrada_em ? "encerrado" : d.assumida_em ? "em atendimento" : "na fila"].filter(Boolean).join(" · ");
    case "negocio": {
      const quem = d.negocio ? ` (${d.negocio})` : "";
      if (e.titulo === "valor") return `Valor alterado de ${dinheiro(d.de)} para ${dinheiro(d.para)}${quem}`;
      const etapa = d.etapa ? `: ${d.etapa}` : "";
      const motivo = d.motivo ? ` · ${d.motivo}` : "";
      return `${NOME_NEGOCIO[e.titulo] || e.titulo}${etapa}${motivo}${quem}`;
    }
    case "tarefa": return `${e.titulo}${d.vence_em ? ` · vence ${data(d.vence_em)}` : ""}`;
    case "tarefa_concluida": return `Concluída: ${e.titulo}`;
    case "pedido": return `Pedido ${NOME_PEDIDO[e.titulo] || e.titulo} · ${dinheiro(d.total)}${d.plataforma ? ` · ${d.plataforma}` : ""}`;
    case "pagamento": {
      const parcela = d.total_parcelas > 1 ? ` · parcela ${d.parcela || "?"}/${d.total_parcelas}` : "";
      return `${NOME_PAGAMENTO[e.titulo] || e.titulo} de ${dinheiro(Math.abs(d.valor))}${d.metodo ? ` · ${d.metodo}` : ""}${parcela}`;
    }
    case "matricula": return `Matriculada em ${e.titulo} (${NOME_MATRICULA[d.status] || d.status})`;
    case "matricula_concluida": return `Concluiu ${e.titulo}`;
    case "nps": return `Nota ${d.nota}${d.turma ? ` para ${d.turma}` : ""}${d.comentario ? ` · “${d.comentario}”` : ""}`;
    case "consentimento":
      return `${d.concedido ? "Autorizou" : "Retirou a autorização de"}: ${NOME_FINALIDADE[e.titulo] || e.titulo} · ${NOME_BASE[d.base_legal] || d.base_legal}${d.fonte ? ` · ${d.fonte}` : ""}`;
    case "papel": return `Passou a ${NOME_PAPEL[e.titulo] ? `ser ${NOME_PAPEL[e.titulo]}` : e.titulo}${d.motivo ? ` · ${String(d.motivo).replaceAll("_", " ")}` : ""}`;
    case "indicacao": return `${e.titulo}${d.outra_pessoa ? ` ${d.outra_pessoa}` : ""} · ${NOME_INDICACAO[d.status] || d.status}`;
    case "disparo": return `Recebeu o disparo “${e.titulo}”${d.estado ? ` (${d.estado})` : ""}`;
    default: return e.titulo || "";
  }
}
