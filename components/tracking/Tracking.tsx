"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { DOMINIO_COOKIES, GA4_ID, META_PIXEL_ID } from "@/lib/tracking/config";
import { lerConsentimento } from "@/lib/tracking/consent";
import { useConsentimento } from "@/lib/tracking/useConsentimento";
import {
  aoAceitarAtribuicao,
  iniciarAtribuicao,
  limparAtribuicaoGuardada,
  obterAtribuicao,
} from "@/lib/tracking/attribution";
import { iniciarGa4, iniciarPixel, revogarPixel, track } from "@/lib/tracking/events";

/** Páginas de produto: viram `ViewContent` (o visitante olhou uma oferta). */
const PAGINAS_DE_PRODUTO = [
  /^\/escola\/.+/,
  /^\/mapa-do-ugc/,
  /^\/aulao-social-media/,
  /^\/mentoria/,
  /^\/analise-de-portfolio-e-abordagem/,
  /^\/portfolio-profissional-ia/,
  /^\/template-portfolio-ugc/,
  /^\/comunidade/,
  /^\/creators-da-amazonia/,
];

const COMUNIDADE_HOST = "comunidade.ousadiamarketing.com.br";

type TipoLink = "whatsapp" | "grupo" | "checkout" | "plataforma";

function classificar(url: URL): TipoLink | null {
  if (url.hostname === "wa.me" || url.hostname === "api.whatsapp.com") return "whatsapp";
  if (url.hostname === "chat.whatsapp.com") return "grupo";
  if (url.hostname === "pay.herospark.com") return "checkout";
  if (url.hostname === COMUNIDADE_HOST) return "plataforma";
  return null;
}

/** Rótulo do botão: `data-track` (se houver) ou o texto que a pessoa vê. */
function rotuloDoBotao(a: HTMLAnchorElement): string {
  const marcado = a.dataset.track;
  if (marcado) return marcado.slice(0, 60);
  const texto = a.getAttribute("aria-label") ?? a.textContent ?? "";
  return texto.replace(/\s+/g, " ").trim().slice(0, 60);
}

/** Onde na página o botão está: menu, rodapé, flutuante ou o título da seção. */
function secaoDoBotao(a: HTMLAnchorElement): string {
  if (a.hasAttribute("data-whatsapp-float")) return "botao-flutuante";
  if (a.closest("header")) return "menu";
  if (a.closest("footer")) return "rodape";
  const s = a.closest("section");
  if (!s) return "";
  return (s.id || s.querySelector("h1,h2")?.textContent || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);
}

/**
 * O link do WhatsApp leva junto a página e a origem, na própria mensagem, pra
 * quem atende saber de onde a pessoa veio. Só a página vai sem aceite de cookies;
 * a origem (fonte/meio) só com aceite.
 */
function marcarWhatsApp(a: HTMLAnchorElement, url: URL, botao: string): void {
  if (a.dataset.waMarcado) return;
  a.dataset.waMarcado = "1";

  const partes = ["via site", window.location.pathname];
  if (botao) partes.push(`botão: ${botao}`);
  if (lerConsentimento() === "granted") {
    const t = obterAtribuicao().ultimo;
    if (t && t.fonte !== "direto") partes.push(`${t.fonte}/${t.meio}`);
  }
  const marca = `(${partes.join(" · ")})`;

  const original = url.searchParams.get("text") ?? "";
  const texto = original ? `${original}\n\n${marca}` : marca;
  const outros = [...url.searchParams]
    .filter(([k]) => k !== "text")
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`);
  a.href = `${url.origin}${url.pathname}?${[...outros, `text=${encodeURIComponent(texto)}`].join("&")}`;
}

/** Leva as UTMs da visita para o checkout e para a plataforma (outro endereço). */
function repassarUtms(a: HTMLAnchorElement, url: URL): void {
  if (lerConsentimento() !== "granted") return;
  const t = obterAtribuicao().ultimo;
  if (!t || t.fonte === "direto") return;
  const utms: [string, string][] = [
    ["utm_source", t.fonte],
    ["utm_medium", t.meio],
    ["utm_campaign", t.campanha],
    ["utm_content", t.conteudo],
  ];
  for (const [k, v] of utms) {
    if (v && !url.searchParams.has(k)) url.searchParams.set(k, v);
  }
  a.href = url.toString();
}

function aoClicar(e: MouseEvent): void {
  if (e.button !== 0) return;
  const alvo = e.target instanceof Element ? e.target : null;
  const a = alvo?.closest<HTMLAnchorElement>("a[href]");
  if (!a) return;

  let url: URL;
  try {
    url = new URL(a.href, window.location.href);
  } catch {
    return;
  }
  const tipo = classificar(url);
  if (!tipo) return;

  const botao = rotuloDoBotao(a);
  const dados = { pagina: window.location.pathname, botao, secao: secaoDoBotao(a) };

  if (tipo === "whatsapp") {
    marcarWhatsApp(a, url, botao);
    track("Contact", { ...dados, canal: "whatsapp" });
  } else if (tipo === "grupo") {
    track("Contact", { ...dados, canal: "grupo-whatsapp" });
  } else if (tipo === "checkout") {
    repassarUtms(a, url);
    track("InitiateCheckout", { ...dados, content_name: url.pathname.slice(1) });
  } else {
    repassarUtms(a, url);
    track("CliquePlataforma", { ...dados, destino: url.pathname }, { personalizado: true });
  }
}

function apagarCookiesDaMeta(): void {
  for (const nome of ["_fbp", "_fbc"]) {
    document.cookie = `${nome}=; Max-Age=0; path=/; domain=${DOMINIO_COOKIES}`;
    document.cookie = `${nome}=; Max-Age=0; path=/`;
  }
}

/**
 * Pixel da Meta, medição de rotas e marcação automática de botões. Montado uma
 * vez no layout raiz: vale para todas as páginas, sem editar página por página.
 * Nada carrega nem dispara sem o aceite (ver `ConsentBanner`).
 */
export function Tracking() {
  const pathname = usePathname();
  const consent = useConsentimento();

  useEffect(() => {
    iniciarAtribuicao();
    // Captura: roda antes do clique seguir o link, pra marcar o endereço a tempo.
    document.addEventListener("click", aoClicar, true);
    return () => document.removeEventListener("click", aoClicar, true);
  }, []);

  // Quando a escolha muda: aceitar passa a guardar a origem; recusar apaga tudo.
  useEffect(() => {
    if (consent === "granted") {
      aoAceitarAtribuicao();
    } else if (consent !== undefined) {
      limparAtribuicaoGuardada();
      revogarPixel();
      apagarCookiesDaMeta();
    }
  }, [consent]);

  // A cada página (inclusive troca de rota sem recarregar) e quando o aceite chega.
  useEffect(() => {
    if (consent !== "granted") return;
    iniciarPixel();
    iniciarGa4();
    track("PageView", { pagina: pathname });
    if (PAGINAS_DE_PRODUTO.some((re) => re.test(pathname))) {
      track("ViewContent", { content_name: pathname, content_category: "oferta" });
    }
  }, [consent, pathname]);

  if (consent !== "granted") return null;
  return (
    <>
      {META_PIXEL_ID && (
        <Script
          id="meta-pixel-lib"
          src="https://connect.facebook.net/en_US/fbevents.js"
          strategy="afterInteractive"
        />
      )}
      {GA4_ID && (
        <Script
          id="ga4-lib"
          src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
          strategy="afterInteractive"
        />
      )}
    </>
  );
}

