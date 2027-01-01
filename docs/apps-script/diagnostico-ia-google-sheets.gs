/**
 * OUSADIA MARKETING · Backend do Diagnóstico de IA da Ousadia (Apps Script)
 * -------------------------------------------------------------------
 * Guarda cada resposta de `/diagnostico/ia` na aba "IA" da planilha "Leads
 * Diagnóstico de IA", monta a aba "Painel" (contagens, médias e gráficos) e
 * devolve ao site a média de quem já fez (GET ?medias=ia). Versão 5
 * (01/01/2027): diagnóstico de 10 perguntas pra alinhar a imersão de IA para
 * Empreendedores (30 e 31/01). Cada resposta tem coluna própria, inclusive as
 * caixas de seleção (opções separadas por "; ") e a resposta aberta "o que
 * faria valer a pena". O cadastro ganhou escolaridade e o nome ficou opcional
 * (as contagens usam a coluna do e-mail). São 3 competências: experiência,
 * comunicação e processos. Grava numa aba NOVA, "Diagnóstico IA 2027", pra
 * não misturar com as versões anteriores. As abas antigas ("IA 2027" da
 * versão 4, se existir, "IA" da versão 3 e "Untitled" da versão 1, inclusive
 * a resposta real do Jackson) ficam guardadas: NÃO apague.
 *
 * Depois de implantar: apague a aba "Painel" e rode `montarPainel` uma vez no
 * editor (botão Executar), pra o painel passar a ler a aba nova.
 *
 * O Diagnóstico de Social Media tem planilha e script próprios
 * (`diagnostico-social-media-google-sheets.gs`), porque a mentora recebe
 * aqueles leads.
 *
 * Implantação atual: 18/10/2026, URL `AKfycbxeYn40…` (a v1 usava `AKfycbxr7wy…`).
 *
 * COMO ATUALIZAR:
 * 1. Abra a planilha:
 *    https://docs.google.com/spreadsheets/d/1lBB1aMhAjT3VglxVafMydlN69sFbQliiFQrFAhst3QM/edit
 * 2. Extensões > Apps Script. Apague tudo e cole este arquivo. Salve.
 * 3. Implantar > Gerenciar implantações > lápis > Versão: "Nova versão" >
 *    Implantar. A URL não muda (`SHEET_ENDPOINT_DIAGNOSTICO_IA`, em
 *    `lib/site.ts`).
 * 4. Se o Google pedir autorização nova (gráficos e cache), autorize.
 *
 * Se mudar este código depois: Implantar > Gerenciar implantações > lápis >
 * Versão: "Nova versão". Sem isso a URL continua rodando o código antigo.
 *
 * SEGURANÇA: a URL é pública (precisa ser, pro site gravar). Por isso o script
 * corta cada campo num tamanho máximo, tira = + - @ do começo (viraria
 * fórmula no Sheets), exige e-mail válido e consentimento, e limita os avisos
 * por e-mail a AVISOS_POR_HORA. O GET de médias só devolve números agregados.
 */

// Planilha "Leads Diagnóstico de IA".
var SHEET_ID = "1lBB1aMhAjT3VglxVafMydlN69sFbQliiFQrFAhst3QM";

var TESTE = "ia";
var NOME = "Diagnóstico de IA da Ousadia";
var ABA = "Diagnóstico IA 2027";

// E-mail que recebe aviso de cada resposta (vários: separe por vírgula). Vazio = sem aviso.
var EMAIL_AVISO = "ousadiamkt@gmail.com";

// Máximo de avisos por hora. Passou disso, a resposta é gravada sem aviso.
var AVISOS_POR_HORA = 20;

// Mesma ordem e mesmas chaves de `dimensoes` em `lib/diagnostico-ia.ts`.
var DIMENSOES = [
  { key: "experiencia", nome: "Experiência e uso" },
  { key: "comunicacao", nome: "Comunicação com a IA" },
  { key: "processos", nome: "Processos do negócio" },
];

// Perguntas, na ordem do teste: coluna da planilha e rótulo do e-mail.
var PERGUNTAS = [
  { key: "negocio", rotulo: "Negócio" },
  { key: "segmento", rotulo: "Área" },
  { key: "semana_fora", rotulo: "Uma semana fora" },
  { key: "frequencia", rotulo: "Frequência de uso de IA" },
  { key: "ias_usadas", rotulo: "IAs que já usou" },
  { key: "como_conversa", rotulo: "Como conversa com a IA" },
  { key: "ja_fez", rotulo: "O que já fez com IA" },
  { key: "tipo_prompt", rotulo: "Pedidos que já montou" },
  { key: "sair_sabendo", rotulo: "Quer sair sabendo" },
  { key: "valer_a_pena", rotulo: "Pra valer a pena" },
];

// Opções da pergunta "sair_sabendo" (mesmo texto de `lib/diagnostico-ia.ts`),
// pra contar no Painel cada uma que aparece na célula.
var OPCOES_SAIR = [
  "Fazer o diagnóstico do meu negócio com a IA e saber o que resolver primeiro",
  "Escrever pedidos que dão resposta boa de primeira",
  "Responder clientes no WhatsApp com respostas prontas",
  "Fazer orçamento e proposta com a IA",
  "Tirar do improviso a tarefa que mais se repete",
  "Ter um assistente do negócio funcionando",
  "Criar uma automação simples, sem código",
  "Usar IA com segurança, sem expor dados",
  "Usar a IA no celular, no dia a dia",
  "Ensinar minha equipe a usar",
];

// Tamanho máximo de cada campo.
var LIMITE = {
  respostas: 400, profissao: 120, nome: 120, escolaridade: 60, negocio: 80, segmento: 80,
  semana_fora: 80, frequencia: 60, ias_usadas: 300, como_conversa: 400, ja_fez: 400,
  tipo_prompt: 400, sair_sabendo: 400, valer_a_pena: 600,
};
var LIMITE_PADRAO = 80;

// Abaixo disso o site não mostra a média (poucos dados, risco de expor alguém).
var MINIMO_PARA_MEDIA = 10;

function colunas() {
  var c = ["data", "nome", "email", "whatsapp", "profissao", "faixa_etaria", "escolaridade"];
  PERGUNTAS.forEach(function (q) { c.push(q.key); });
  c.push("nivel", "pontos");
  DIMENSOES.forEach(function (d) { c.push(d.key + "_pct"); });
  return c.concat(["respostas", "consentimento", "politica"]);
}

function planilha() {
  return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function abaRespostas(p) {
  var sheet = p.getSheetByName(ABA);
  // Sem posição fixa: no fim. (O script da v1 gravava na 1ª aba da planilha.)
  if (!sheet) sheet = p.insertSheet(ABA);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(colunas());
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, colunas().length).setFontWeight("bold");
    sheet.getRange("A:A").setNumberFormat("dd/MM/yyyy HH:mm");
  }
  return sheet;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var bruto = e && e.postData ? String(e.postData.contents || "") : "";
    if (!bruto || bruto.length > 5000) return json({ ok: false, erro: "envio inválido" });
    var dados = JSON.parse(bruto) || {};

    var email = String(dados.email || "").trim().toLowerCase();
    if (email.length > 120 || !/^[^@\s=+\-][^@\s]*@[^@\s]+\.[^@\s]+$/.test(email)) {
      return json({ ok: false, erro: "e-mail inválido" });
    }
    if (String(dados.consentimento || "") !== "sim") {
      return json({ ok: false, erro: "sem consentimento" });
    }
    if (String(dados.teste || TESTE) !== TESTE) {
      return json({ ok: false, erro: "teste desconhecido" });
    }

    var linha = colunas().map(function (c) {
      if (c === "data") return new Date();
      if (c === "email") return email;
      return limpar(dados[c], LIMITE[c] || LIMITE_PADRAO);
    });

    lock.waitLock(30000);
    var p = planilha();
    var sheet = abaRespostas(p);
    sheet.appendRow(linha);
    if (!p.getSheetByName("Painel")) montarPainel();
    lock.releaseLock();

    if (EMAIL_AVISO && podeAvisar()) {
      var nome = limpar(dados.nome, 120);
      var respostas = PERGUNTAS.map(function (q) {
        return q.rotulo + ": " + (limpar(dados[q.key], LIMITE[q.key] || LIMITE_PADRAO) || "(sem resposta)");
      }).join("\n");
      var competencias = DIMENSOES.map(function (d) {
        return d.nome + ": " + limpar(dados[d.key + "_pct"], 5) + "%";
      }).join("\n");
      MailApp.sendEmail({
        to: EMAIL_AVISO,
        subject: NOME + ": " + (nome || email) + " (" + limpar(dados.nivel, 40) + ")",
        body:
          "Nova resposta no " + NOME + ":\n\n" +
          "Nome: " + (nome || "(não informou)") + "\n" +
          "E-mail: " + email + "\n" +
          "WhatsApp: " + limpar(dados.whatsapp, 40) + "\n" +
          "Profissão: " + limpar(dados.profissao, 120) + "\n" +
          "Faixa etária: " + limpar(dados.faixa_etaria, 40) + "\n" +
          "Escolaridade: " + limpar(dados.escolaridade, 60) + "\n\n" +
          respostas + "\n\n" +
          "Nível: " + limpar(dados.nivel, 40) + " (" + limpar(dados.pontos, 10) + " pontos)\n" +
          competencias + "\n\n" +
          "Planilha: " + p.getUrl(),
      });
    }

    return json({ ok: true });
  } catch (err) {
    try { lock.releaseLock(); } catch (_) {}
    return json({ ok: false, erro: String(err) });
  }
}

/**
 * GET sem parâmetro: teste de que está no ar.
 * GET ?medias=<teste>: média de cada competência (em %) e quantas respostas
 * existem. Só números agregados, nada de dado pessoal. Guardado 10 minutos.
 */
function doGet(e) {
  var pedido = e && e.parameter ? e.parameter.medias : null;
  if (!pedido) return ContentService.createTextOutput(NOME + " online");
  if (pedido !== TESTE) return json({ ok: false, erro: "teste desconhecido" });

  var cache = CacheService.getScriptCache();
  var guardado = cache.get("medias");
  if (guardado) return ContentService.createTextOutput(guardado).setMimeType(ContentService.MimeType.JSON);

  var sheet = planilha().getSheetByName(ABA);
  var resposta = { ok: true, n: 0, dims: null };
  if (sheet && sheet.getLastRow() > 1) {
    var valores = sheet.getDataRange().getValues();
    var cab = valores.shift();
    var iEmail = cab.indexOf("email");
    var linhas = valores.filter(function (l) { return l[iEmail] !== ""; });
    resposta.n = linhas.length;
    if (linhas.length >= MINIMO_PARA_MEDIA) {
      resposta.dims = {};
      DIMENSOES.forEach(function (d) {
        var i = cab.indexOf(d.key + "_pct");
        var nums = linhas.map(function (l) { return Number(l[i]); }).filter(function (v) { return !isNaN(v); });
        var soma = nums.reduce(function (a, b) { return a + b; }, 0);
        resposta.dims[d.key] = nums.length ? Math.round(soma / nums.length) : 0;
      });
    }
  }
  var texto = JSON.stringify(resposta);
  cache.put("medias", texto, 600);
  return ContentService.createTextOutput(texto).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Monta (ou remonta) a aba "Painel": números gerais, média das competências,
 * contagens por nível, o que querem sair sabendo, negócio, área, uma semana
 * fora, frequência de uso, faixa etária, escolaridade e mês, e gráficos. Tudo
 * é fórmula: atualiza sozinho a cada nova resposta. Roda sozinho na primeira
 * resposta; para refazer, apague a aba Painel e rode esta função no editor
 * (botão Executar). As contagens usam a coluna do e-mail, porque o nome é
 * opcional.
 */
function montarPainel() {
  var p = planilha();
  abaRespostas(p);
  var velho = p.getSheetByName("Painel");
  if (velho) p.deleteSheet(velho);
  var painel = p.insertSheet("Painel");

  // Separador de argumentos das fórmulas: em planilha em português é ";"
  // (setFormula segue o idioma da planilha). Com "," dá #ERROR!.
  var S = /^(en|ja|zh|ko|th|he|hi)/.test(p.getSpreadsheetLocale()) ? "," : ";";
  var cols = colunas();
  var aba = "'" + ABA + "'";
  var L = function (nome) { return letra(cols.indexOf(nome) + 1); };
  var E = L("email");
  var dados = aba + "!A1:" + letra(cols.length);
  var contaPor = function (nome, rotulo) {
    return '=IFERROR(QUERY(' + dados + S + '"select ' + L(nome) + ', count(' + E + ') where ' + E + ' is not null and ' +
      L(nome) + " <> '' group by " + L(nome) + " order by count(" + E + ") desc label " + L(nome) + " '" +
      rotulo + "', count(" + E + ") 'Pessoas'\"" + S + "1)" + S + "\"Sem respostas ainda\")";
  };

  painel.getRange("A1").setValue("Painel · " + NOME).setFontSize(16).setFontWeight("bold");
  painel.getRange("A2").setValue("Atualiza sozinho a cada resposta. Não edite: as fórmulas leem a aba " + ABA + ".")
    .setFontColor("#666666");

  painel.getRange("A4:B5").setValues([
    ["Total de respostas", "=COUNTA(" + aba + "!" + E + "2:" + E + ")"],
    ["Últimos 7 dias", "=COUNTIF(" + aba + "!A2:A" + S + '">="&(TODAY()-7))'],
  ]);

  painel.getRange("A7:B7").setValues([["Competência", "Média (%)"]]);
  DIMENSOES.forEach(function (d, k) {
    var c = L(d.key + "_pct");
    painel.getRange(8 + k, 1, 1, 2).setValues([[
      d.nome,
      "=IFERROR(ROUND(AVERAGE(" + aba + "!" + c + "2:" + c + ")" + S + "0)" + S + "\"\")",
    ]]);
  });

  // O que querem sair sabendo: cada opção conta quando aparece na célula.
  var cS = L("sair_sabendo");
  painel.getRange("A13:B13").setValues([["Querem sair sabendo", "Pessoas"]]);
  OPCOES_SAIR.forEach(function (o, k) {
    painel.getRange(14 + k, 1, 1, 2).setValues([[
      o,
      "=COUNTIF(" + aba + "!" + cS + "2:" + cS + S + '"*' + o.replace(/"/g, '""') + '*")',
    ]]);
  });

  painel.getRange("D3").setValue("Por nível").setFontWeight("bold");
  painel.getRange("D4").setFormula(contaPor("nivel", "Nível"));
  painel.getRange("D11").setValue("Por negócio").setFontWeight("bold");
  painel.getRange("D12").setFormula(contaPor("negocio", "Negócio"));
  painel.getRange("D21").setValue("Por área").setFontWeight("bold");
  painel.getRange("D22").setFormula(contaPor("segmento", "Área"));
  painel.getRange("D32").setValue("Uma semana fora").setFontWeight("bold");
  painel.getRange("D33").setFormula(contaPor("semana_fora", "O negócio"));
  painel.getRange("D40").setValue("Frequência de uso de IA").setFontWeight("bold");
  painel.getRange("D41").setFormula(contaPor("frequencia", "Frequência"));
  painel.getRange("G3").setValue("Por faixa etária").setFontWeight("bold");
  painel.getRange("G4").setFormula(contaPor("faixa_etaria", "Faixa etária"));
  painel.getRange("G14").setValue("Por escolaridade").setFontWeight("bold");
  painel.getRange("G15").setFormula(contaPor("escolaridade", "Escolaridade"));
  painel.getRange("G26").setValue("Por mês").setFontWeight("bold");
  painel.getRange("G27").setFormula(
    '=IFERROR(QUERY(' + dados + S + '"select year(A), month(A)+1, count(' + E + ') where A is not null group by year(A), month(A)+1 ' +
    "order by year(A), month(A)+1 label year(A) 'Ano', month(A)+1 'Mês', count(" + E + ") 'Pessoas'\"" + S + "1)" + S + "\"Sem respostas ainda\")"
  );

  [1, 4, 7].forEach(function (c) { painel.setColumnWidth(c, 260); });
  painel.getRangeList(["A4:A5", "A7:B7", "A13:B13", "D4:E4", "D12:E12", "D22:E22", "D33:E33", "D41:E41", "G4:H4", "G15:H15", "G27:I27"])
    .setFontWeight("bold");

  var grafico = function (tipo, faixa, titulo, linha) {
    painel.insertChart(
      painel.newChart()
        .setChartType(tipo)
        .addRange(painel.getRange(faixa))
        .setNumHeaders(1)
        .setOption("title", titulo)
        .setOption("legend", { position: tipo === Charts.ChartType.PIE ? "right" : "none" })
        .setPosition(linha, 11, 0, 0)
        .build()
    );
  };
  grafico(Charts.ChartType.COLUMN, "A7:B" + (7 + DIMENSOES.length), "Média das competências (%)", 1);
  grafico(Charts.ChartType.BAR, "A13:B" + (13 + OPCOES_SAIR.length), "O que querem sair sabendo", 20);
  grafico(Charts.ChartType.PIE, "D4:E8", "Pessoas por nível", 39);
  grafico(Charts.ChartType.PIE, "D12:E18", "Pessoas por negócio", 58);
  grafico(Charts.ChartType.BAR, "D22:E29", "Pessoas por área", 77);
  grafico(Charts.ChartType.BAR, "G15:H23", "Pessoas por escolaridade", 96);
}

/** 1 → A, 27 → AA. */
function letra(n) {
  var s = "";
  while (n > 0) {
    var r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Texto curto e sem começar com = + - @ (viraria fórmula no Sheets). */
function limpar(v, max) {
  return String(v == null ? "" : v)
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, max)
    .replace(/^[=+\-@]+/, "");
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
