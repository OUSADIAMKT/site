/**
 * OUSADIA MARKETING · Backend da Lista de Espera dos cursos encerrados
 * (Google Apps Script)
 * -------------------------------------------------------------------
 * Atende as páginas de venda com data vencida (Oficina Destrave, Aulão de
 * Social Media, Imersão Mapa do UGC, Social Media Ousado). Para cada pessoa
 * que entra na lista, este script:
 *   1. grava data, produto, nome, e-mail e WhatsApp numa planilha;
 *   2. avisa por e-mail, na hora, com os dados de contato.
 * 100% gratuito. Mesmo padrão da lista da Mentoria
 * (`mentoria-lista-espera-google-sheets.gs`), com a coluna "produto" a mais
 * pra separar as listas dentro de uma planilha só (filtre pela coluna B).
 *
 * COMO USAR (uma vez só):
 * 1. No Google Drive, crie uma planilha nova (ex.: "Lista de espera — Escola").
 * 2. Na planilha: Extensões > Apps Script. Apague o conteúdo e cole este arquivo.
 * 3. Ajuste EMAIL_AVISO abaixo, se quiser outro e-mail pro aviso.
 * 4. Implantar > Nova implantação > tipo "App da Web".
 *    - Executar como: Eu.
 *    - Quem tem acesso: Qualquer pessoa.
 * 5. Autorize o acesso quando o Google pedir.
 * 6. Teste a URL gerada no navegador (GET): deve responder "Lista de espera
 *    Escola online". Se pedir login do Google, repita o passo 4 com "Qualquer
 *    pessoa".
 * 7. Cole a URL (termina em `/exec`) em `SHEET_ENDPOINT_LISTA_ESPERA`, em
 *    `lib/site.ts`, ou na variável NEXT_PUBLIC_SHEET_ENDPOINT_LISTA_ESPERA do
 *    build. Faça um novo deploy: o formulário aparece sozinho nas páginas.
 *
 * Se mudar este código depois: Implantar > Gerenciar implantações > lápis >
 * Versão: "Nova versão". Sem isso a URL continua rodando o código antigo.
 *
 * SEGURANÇA: a URL é pública (precisa ser, pro site gravar), então qualquer
 * pessoa pode mandar dados pra ela. Por isso o script corta cada campo num
 * tamanho máximo, exige nome e e-mail válidos, grava como texto (célula
 * começando com = + - @ viraria fórmula no Sheets) e limita os avisos por
 * e-mail a AVISOS_POR_HORA.
 */

// E-mail que recebe o aviso de nova entrada. Vazio = sem aviso.
var EMAIL_AVISO = "ousadiamkt@gmail.com";

// Máximo de avisos por hora. Passou disso, a entrada é gravada sem aviso.
var AVISOS_POR_HORA = 20;

// Ordem das colunas na planilha (cabeçalho criado automaticamente).
var COLUNAS = ["data", "produto", "nome", "email", "whatsapp", "consentimento", "atribuicao"];

// Tamanho máximo de cada campo (contra abuso).
var LIMITE_CAMPO = 120;

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var bruto = e && e.postData ? String(e.postData.contents || "") : "";
    if (!bruto || bruto.length > 2000) return json({ ok: false, erro: "envio inválido" });
    var dados = JSON.parse(bruto);

    var produto = celula(dados && dados.produto);
    var nome = celula(dados && dados.nome);
    var email = String((dados && dados.email) || "").trim().toLowerCase();
    var whatsapp = celula(dados && dados.whatsapp);
    var consentimento = celula(dados && dados.consentimento);
    // De onde a pessoa veio (primeira e última origem + página de entrada).
    var atribuicao = celula(dados && dados.atribuicao, 220);

    if (produto.length < 2) return json({ ok: false, erro: "produto inválido" });
    if (nome.length < 2) return json({ ok: false, erro: "nome inválido" });
    if (email.length > LIMITE_CAMPO || !/^[^@\s=+\-][^@\s]*@[^@\s]+\.[^@\s]+$/.test(email)) {
      return json({ ok: false, erro: "e-mail inválido" });
    }

    lock.waitLock(30000);
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(COLUNAS);
    sheet.appendRow([new Date().toISOString(), produto, nome, email, whatsapp, consentimento, atribuicao]);
    lock.releaseLock();

    if (EMAIL_AVISO && podeAvisar()) {
      MailApp.sendEmail({
        to: EMAIL_AVISO,
        subject: "Lista de espera " + produto + ": " + nome,
        body:
          "Nova entrada na lista de espera:\n\n" +
          "Produto: " + produto + "\n" +
          "Nome: " + nome + "\n" +
          "E-mail: " + email + "\n" +
          "WhatsApp: " + (whatsapp || "—") + "
" +
          "Origem: " + (atribuicao || "—"),
      });
    }

    return json({ ok: true });
  } catch (err) {
    try { lock.releaseLock(); } catch (_) {}
    return json({ ok: false, erro: String(err) });
  }
}

/** Valor de uma célula: texto curto, cortado no limite e protegido contra fórmula. */
function celula(v, max) {
  var s = String(v == null ? "" : v).trim().slice(0, max || LIMITE_CAMPO);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

/** Conta os avisos da hora corrente; false quando passou do limite. */
function podeAvisar() {
  var cache = CacheService.getScriptCache();
  var chave = "avisos:" + Utilities.formatDate(new Date(), "America/Belem", "yyyyMMddHH");
  var n = Number(cache.get(chave) || 0);
  if (n >= AVISOS_POR_HORA || MailApp.getRemainingDailyQuota() < 1) return false;
  cache.put(chave, String(n + 1), 3600);
  return true;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Permite testar a URL no navegador (deve responder "Lista de espera Escola online").
function doGet() {
  return ContentService.createTextOutput("Lista de espera Escola online");
}
