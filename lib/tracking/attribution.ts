import { lerConsentimento } from "@/lib/tracking/consent";

/**
 * De onde veio cada visitante. Guarda dois "toques":
 * - primeiro: a primeira origem conhecida (quem descobriu a Ousadia);
 * - último: a origem mais recente com sinal (quem trouxe de volta pra comprar).
 *
 * Leitura: UTMs do link (`?utm_source=...`), `fbclid` (clique em anúncio da
 * Meta), `gclid` (Google Ads) e o site de onde a pessoa chegou (referrer).
 * Só é guardada no navegador (90 dias) depois do aceite; sem aceite, vale só
 * para a visita atual.
 */

export type Toque = {
  fonte: string;
  meio: string;
  campanha: string;
  conteudo: string;
  pagina: string;
  quando: string;
};

type Estado = { primeiro: Toque | null; ultimo: Toque | null };

const CHAVE = "ousadia-atrib-v1";
const VALIDADE_MS = 90 * 24 * 60 * 60 * 1000;
const DIRETO = "direto";

let memoria: Estado = { primeiro: null, ultimo: null };
let iniciada = false;

function limpa(v: string | null | undefined, max = 40): string {
  return (v ?? "").trim().toLowerCase().slice(0, max);
}

/** Traduz o endereço de onde a pessoa chegou em fonte/meio. */
function classificarReferrer(host: string): { fonte: string; meio: string } {
  const h = host.replace(/^www\./, "");
  if (/(^|\.)instagram\.com$/.test(h)) return { fonte: "instagram", meio: "social" };
  if (/(^|\.)facebook\.com$/.test(h) || h === "fb.com") return { fonte: "facebook", meio: "social" };
  if (/(^|\.)google\./.test(h)) return { fonte: "google", meio: "organic" };
  if (/(^|\.)(bing|duckduckgo|yahoo|ecosia)\./.test(h)) return { fonte: h.split(".")[0], meio: "organic" };
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return { fonte: "youtube", meio: "social" };
  if (/(^|\.)tiktok\.com$/.test(h)) return { fonte: "tiktok", meio: "social" };
  if (h === "t.co" || /(^|\.)(twitter|x)\.com$/.test(h)) return { fonte: "x", meio: "social" };
  if (/(^|\.)(linkedin\.com|lnkd\.in)$/.test(h)) return { fonte: "linkedin", meio: "social" };
  if (/(^|\.)(whatsapp\.com|wa\.me)$/.test(h)) return { fonte: "whatsapp", meio: "social" };
  return { fonte: h.slice(0, 40), meio: "referral" };
}

/** O toque desta visita, lido do endereço e do referrer. */
function toqueAtual(): Toque {
  const p = new URLSearchParams(window.location.search);
  const utmFonte = limpa(p.get("utm_source"));
  let fonte = DIRETO;
  let meio = "nenhum";

  if (utmFonte) {
    fonte = utmFonte;
    meio = limpa(p.get("utm_medium")) || "(sem meio)";
  } else if (p.get("fbclid")) {
    fonte = "meta";
    meio = "fbclid";
  } else if (p.get("gclid")) {
    fonte = "google";
    meio = "cpc";
  } else if (document.referrer) {
    try {
      const ref = new URL(document.referrer);
      if (ref.hostname !== window.location.hostname) {
        ({ fonte, meio } = classificarReferrer(ref.hostname));
      }
    } catch {
      // referrer inválido: conta como direto
    }
  }

  return {
    fonte,
    meio,
    campanha: limpa(p.get("utm_campaign"), 60) || "(sem campanha)",
    conteudo: limpa(p.get("utm_content"), 60),
    pagina: window.location.pathname,
    quando: new Date().toISOString(),
  };
}

function lerArmazenado(): Estado | null {
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    if (!bruto) return null;
    const e = JSON.parse(bruto) as Estado;
    const idade = e.primeiro ? Date.now() - Date.parse(e.primeiro.quando) : 0;
    return idade > VALIDADE_MS ? null : e;
  } catch {
    return null;
  }
}

function gravarArmazenado(): void {
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(memoria));
  } catch {
    // sem armazenamento: vale só nesta visita
  }
}

/** Apaga o que foi guardado (visitante recusou ou revogou). */
export function limparAtribuicaoGuardada(): void {
  try {
    window.localStorage.removeItem(CHAVE);
  } catch {
    // ignora
  }
}

/** Lê a origem desta visita. Chamar uma vez por carregamento de página. */
export function iniciarAtribuicao(): void {
  if (typeof window === "undefined" || iniciada) return;
  iniciada = true;

  if (lerConsentimento() === "granted") {
    memoria = lerArmazenado() ?? { primeiro: null, ultimo: null };
  }

  const atual = toqueAtual();
  if (!memoria.primeiro) memoria.primeiro = atual;
  if (atual.fonte !== DIRETO || !memoria.ultimo) memoria.ultimo = atual;

  if (lerConsentimento() === "granted") gravarArmazenado();
}

/** Chamar quando o visitante aceita: junta o que já sabemos e passa a guardar. */
export function aoAceitarAtribuicao(): void {
  if (typeof window === "undefined") return;
  const salvo = lerArmazenado();
  if (salvo?.primeiro) memoria.primeiro = salvo.primeiro;
  if (!memoria.ultimo && salvo?.ultimo) memoria.ultimo = salvo.ultimo;
  gravarArmazenado();
}

export function obterAtribuicao(): Estado {
  iniciarAtribuicao();
  return memoria;
}

const resumo = (t: Toque | null) =>
  t ? `${t.fonte}/${t.meio}/${t.campanha}` : "—";

/** Texto curto pra gravar na planilha junto do lead. */
export function atribuicaoTexto(): string {
  const { primeiro, ultimo } = obterAtribuicao();
  const entrada = primeiro?.pagina ?? window.location.pathname;
  return `1º: ${resumo(primeiro)} | último: ${resumo(ultimo)} | entrada: ${entrada}`;
}

/** Acrescenta a origem a um payload de formulário (campo `atribuicao`). */
export function comAtribuicao<T extends object>(dados: T): T & { atribuicao: string } {
  const atribuicao = typeof window === "undefined" ? "" : atribuicaoTexto();
  return { ...dados, atribuicao };
}
