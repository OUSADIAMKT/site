// Cadastro Incorporado do WhatsApp (coexistência), do lado do navegador.
//
// A Meta devolve duas coisas por caminhos diferentes, e é preciso esperar as
// duas: o `code` (na resposta do FB.login) e a conta/número escolhidos (numa
// mensagem postada pela janela da Meta).

const VERSAO = "v23.0";

function carregarSdk(appId) {
  return new Promise((resolve, reject) => {
    const iniciar = () => {
      window.FB.init({ appId, autoLogAppEvents: true, xfbml: false, version: VERSAO });
      resolve(window.FB);
    };
    if (window.FB) return iniciar();
    window.fbAsyncInit = iniciar;
    const s = document.createElement("script");
    s.src = "https://connect.facebook.net/pt_BR/sdk.js";
    s.async = true;
    s.onerror = () => reject(new Error("Não consegui carregar o login da Meta. Desative o bloqueador de anúncios e tente de novo."));
    document.head.appendChild(s);
  });
}

/** Abre a janela da Meta. Resolve com {code, waba_id, phone_number_id}. */
export async function iniciarCadastro({ appId, configId }) {
  const FB = await carregarSdk(appId);

  return new Promise((resolve, reject) => {
    let code = null;
    let sessao = null;

    const concluir = () => {
      if (!code || !sessao) return;
      window.removeEventListener("message", ouvir);
      resolve({ code, waba_id: sessao.waba_id, phone_number_id: sessao.phone_number_id });
    };

    function ouvir(evento) {
      if (!/(^|\.)facebook\.com$/.test(new URL(evento.origin).hostname)) return;
      let msg;
      try { msg = typeof evento.data === "string" ? JSON.parse(evento.data) : evento.data; } catch { return; }
      if (msg?.type !== "WA_EMBEDDED_SIGNUP") return;

      if (msg.event === "CANCEL") {
        window.removeEventListener("message", ouvir);
        return reject(new Error("Cadastro cancelado na janela da Meta."));
      }
      if (String(msg.event || "").startsWith("FINISH") && msg.data?.phone_number_id) {
        sessao = msg.data;
        concluir();
      }
    }
    window.addEventListener("message", ouvir);

    FB.login((resposta) => {
      if (!resposta?.authResponse?.code) {
        window.removeEventListener("message", ouvir);
        return reject(new Error("A Meta não autorizou o cadastro."));
      }
      code = resposta.authResponse.code;
      concluir();
    }, {
      config_id: configId,
      response_type: "code",
      override_default_response_type: true,
      // O que liga a coexistência: o número continua no app do celular.
      extras: { setup: {}, featureType: "whatsapp_business_app_onboarding", sessionInfoVersion: "3" },
    });
  });
}
