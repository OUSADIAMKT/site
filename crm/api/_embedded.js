// Cadastro Incorporado (Embedded Signup) do WhatsApp, com coexistência.
//
// O botão da tela Canais abre a janela da Meta, a pessoa escaneia o QR no app
// WhatsApp Business do celular, e o navegador devolve um `code` de uso único.
// Daqui em diante é tudo no servidor, para o token e o app secret nunca
// passarem pela tela:
//
//   1. troca o code por um token da empresa;
//   2. confere o número na Meta;
//   3. assina o app na conta (sem isso o webhook não recebe nada);
//   4. pede a sincronização do histórico e dos contatos do celular
//      (a Meta só entrega depois de pedido, e dentro de uma janela de tempo).
//
// Os passos 3 e 4 não derrubam o cadastro: se falharem, o número fica ligado e
// o aviso diz o que repetir.

const VERSAO = process.env.WA_API_VERSION || "v23.0";
const BASE = "https://graph.facebook.com";

async function graph(caminho, { metodo = "GET", token, corpo, consulta, fetchFn = fetch } = {}) {
  const url = new URL(`${BASE}/${VERSAO}/${caminho}`);
  for (const [k, v] of Object.entries(consulta || {})) url.searchParams.set(k, v);
  const r = await fetchFn(url, {
    method: metodo,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(corpo ? { "Content-Type": "application/json" } : {}),
    },
    ...(corpo ? { body: JSON.stringify(corpo) } : {}),
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(dados?.error?.error_user_msg || dados?.error?.message || `Meta respondeu ${r.status}`);
  }
  return dados;
}

/**
 * Assina o app na conta do WhatsApp (sem isso o webhook não entrega nada).
 * Não derruba o cadastro: devolve um aviso em texto, ou null se deu certo.
 */
export async function assinarAppNaConta(waba, token, fetchFn = fetch) {
  try {
    await graph(`${waba}/subscribed_apps`, { metodo: "POST", token, fetchFn });
    return null;
  } catch (e) {
    return `Não deu para assinar o app na conta (${e.message}). Sem isso o CRM não recebe mensagens.`;
  }
}

/**
 * @param entrada {code, waba_id, phone_number_id} vindos do navegador
 * @param cfg     {appId, appSecret, fetchFn?}
 * @returns       {token, numero, nome, plataforma, avisos[]}
 */
export async function concluirCadastro(entrada, cfg) {
  const { code, waba_id: waba, phone_number_id: phoneNumberId } = entrada || {};
  if (!code || !waba || !phoneNumberId) throw new Error("A Meta não devolveu código, conta e número. Tente de novo.");
  if (!cfg.appId || !cfg.appSecret) throw new Error("Faltam META_APP_ID e META_APP_SECRET no ambiente do servidor.");
  const fetchFn = cfg.fetchFn || fetch;
  const avisos = [];

  // 1. code -> token
  const t = await graph("oauth/access_token", {
    consulta: { client_id: cfg.appId, client_secret: cfg.appSecret, code }, fetchFn,
  });
  const token = t.access_token;
  if (!token) throw new Error("A Meta não devolveu o token de acesso.");

  // 2. o número existe e é este
  const info = await graph(phoneNumberId, {
    token, fetchFn, consulta: { fields: "display_phone_number,verified_name,platform_type" },
  });

  // 3. assinar o app na conta
  try {
    await graph(`${waba}/subscribed_apps`, { metodo: "POST", token, fetchFn });
  } catch (e) {
    avisos.push(`Não deu para assinar o app na conta (${e.message}). Sem isso o CRM não recebe mensagens.`);
  }

  // 4. histórico e contatos do celular
  for (const tipo of ["smb_app_state_sync", "history"]) {
    try {
      await graph(`${phoneNumberId}/smb_app_data`, {
        metodo: "POST", token, fetchFn, corpo: { messaging_product: "whatsapp", sync_type: tipo },
      });
    } catch (e) {
      avisos.push(`Sincronização "${tipo}" não iniciada (${e.message}).`);
    }
  }

  return {
    token,
    numero: String(info.display_phone_number || "").replace(/\D/g, ""),
    nome: info.verified_name || null,
    plataforma: info.platform_type || null,
    avisos,
  };
}
