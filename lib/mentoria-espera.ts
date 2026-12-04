import { SHEET_ENDPOINT_MENTORIA_ESPERA, POLITICA_VERSAO } from "@/lib/site";
import { enviarAoCrm } from "@/lib/crm";

/**
 * Dispara a entrada na lista de espera da Mentoria em Turma pro Apps Script.
 * **Não bloqueia** — mesmo padrão da Newsletter (`lib/newsletter.ts`): o Apps
 * Script não devolve cabeçalho CORS, então a resposta é sempre opaca.
 * `sendBeacon` é o caminho certo (não segura a UI, sobrevive se a pessoa
 * fechar a aba); `fetch` com `no-cors` e `keepalive` cobre navegadores sem
 * beacon. Confirmação real fica pela planilha ou pelo e-mail de aviso.
 */
export function inscreverListaEsperaMentoria(
  nome: string,
  email: string,
  whatsapp: string,
): boolean {
  if (!SHEET_ENDPOINT_MENTORIA_ESPERA) return false;
  // Cópia para o CRM, em paralelo com a planilha (nome do formulário = o que
  // `crm_produtos.formularios` usa para achar o produto e o dono).
  enviarAoCrm("mentoria-viver-do-digital", { nome, email, whatsapp });
  const corpo = JSON.stringify({
    nome,
    email,
    whatsapp,
    // Enviar o formulário é o aceite: o texto do form remete à política.
    consentimento: `sim (política de ${POLITICA_VERSAO})`,
  });

  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([corpo], { type: "text/plain;charset=utf-8" });
      if (navigator.sendBeacon(SHEET_ENDPOINT_MENTORIA_ESPERA, blob)) return true;
    }
  } catch {
    // cai no fetch abaixo
  }

  try {
    void fetch(SHEET_ENDPOINT_MENTORIA_ESPERA, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: corpo,
    }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}
