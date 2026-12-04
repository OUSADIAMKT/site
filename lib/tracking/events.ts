import { GA4_ID, META_PIXEL_ID } from "@/lib/tracking/config";
import { lerConsentimento } from "@/lib/tracking/consent";
import { obterAtribuicao } from "@/lib/tracking/attribution";

type Fbq = ((...args: unknown[]) => void) & {
  queue: unknown[];
  loaded: boolean;
  version: string;
  push: unknown;
  callMethod?: (...args: unknown[]) => void;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

let pixelIniciado = false;
let ga4Iniciado = false;

/**
 * Cria a fila do pixel antes de a biblioteca da Meta carregar: os eventos
 * disparados nesse meio-tempo (inclusive o primeiro PageView) ficam na fila e a
 * biblioteca os envia quando chegar.
 */
function garantirFbq(): Fbq {
  if (window.fbq) return window.fbq;
  const n = function (...args: unknown[]) {
    if (n.callMethod) n.callMethod(...args);
    else n.queue.push(args);
  } as Fbq;
  n.push = n;
  n.loaded = true;
  n.version = "2.0";
  n.queue = [];
  window.fbq = n;
  if (!window._fbq) window._fbq = n;
  return n;
}

export function iniciarPixel(): void {
  if (!META_PIXEL_ID || pixelIniciado || typeof window === "undefined") return;
  garantirFbq()("init", META_PIXEL_ID);
  pixelIniciado = true;
}

export function iniciarGa4(): void {
  if (!GA4_ID || ga4Iniciado || typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // O gtag.js exige o objeto `arguments`, não um array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  // A rota é medida por nós (a navegação do site não recarrega a página).
  window.gtag("config", GA4_ID, { send_page_view: false });
  ga4Iniciado = true;
}

/** Revoga o aceite no pixel (visitante recusou depois de ter aceitado). */
export function revogarPixel(): void {
  window.fbq?.("consent", "revoke");
}

/** Nome do evento no GA4 (os da Meta são em inglês e padronizados). */
const NOME_GA4: Record<string, string> = {
  PageView: "page_view",
  ViewContent: "view_item",
  Lead: "generate_lead",
  InitiateCheckout: "begin_checkout",
  Contact: "clique_contato",
  CliquePlataforma: "clique_plataforma",
};

function novoId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Origem mais recente do visitante, como parâmetros do evento. */
function parametrosDeOrigem(): Record<string, string> {
  const t = obterAtribuicao().ultimo;
  return t
    ? { origem_fonte: t.fonte, origem_meio: t.meio, origem_campanha: t.campanha }
    : {};
}

/**
 * Dispara um evento nos dois destinos (Meta e GA4), só com aceite.
 * `eventID` é o mesmo nos dois lados e fica pronto pra deduplicar quando a API
 * de Conversões (servidor) entrar.
 */
export function track(
  evento: string,
  params: Record<string, unknown> = {},
  opcoes: { personalizado?: boolean } = {},
): void {
  if (typeof window === "undefined" || lerConsentimento() !== "granted") return;
  const id = novoId();
  const dados = evento === "PageView" ? params : { ...parametrosDeOrigem(), ...params };

  if (META_PIXEL_ID) {
    iniciarPixel();
    window.fbq!(opcoes.personalizado ? "trackCustom" : "track", evento, dados, {
      eventID: id,
    });
  }
  if (GA4_ID) {
    iniciarGa4();
    window.gtag!("event", NOME_GA4[evento] ?? evento, { ...dados, event_id: id });
  }
}

/** Um formulário foi enviado (lista de espera, diagnóstico, newsletter, aplicação...). */
export function registrarLead(formulario: string, extras: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;
  track("Lead", { content_name: formulario, pagina: window.location.pathname, ...extras });
}
