import { comAtribuicao } from "@/lib/tracking/attribution";
import { registrarLead } from "@/lib/tracking/events";
import { SHEET_ENDPOINT_LISTA_ESPERA, POLITICA_VERSAO } from "@/lib/site";

/**
 * Entrada na lista de espera de um produto encerrado, direto pro Apps Script.
 * Mesmo padrão de `lib/mentoria-espera.ts`: não bloqueia, a resposta é opaca
 * (o Apps Script não manda CORS) e a confirmação real é a planilha/e-mail.
 */
export function inscreverListaEspera(
  produto: string,
  nome: string,
  email: string,
  whatsapp: string,
): boolean {
  if (!SHEET_ENDPOINT_LISTA_ESPERA) return false;
  registrarLead("lista-espera", { produto });
  const corpo = JSON.stringify(
    comAtribuicao({
      produto,
      nome,
      email,
      whatsapp,
      consentimento: `sim (política de ${POLITICA_VERSAO})`,
    }),
  );

  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([corpo], { type: "text/plain;charset=utf-8" });
      if (navigator.sendBeacon(SHEET_ENDPOINT_LISTA_ESPERA, blob)) return true;
    }
  } catch {
    // cai no fetch abaixo
  }

  try {
    void fetch(SHEET_ENDPOINT_LISTA_ESPERA, {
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
