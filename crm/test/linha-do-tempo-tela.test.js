// Como a tela conta cada evento da linha do tempo do contato (src/linhaDoTempo.js).
// O `detalhe` vem do banco, então o que mais importa aqui é não quebrar nem
// mentir quando falta campo.

import test from "node:test";
import assert from "node:assert/strict";

const { descreverEvento, ROTULO_TIPO, FILTROS_DA_LINHA, hora } = await import("../src/linhaDoTempo.js");

// O ambiente de teste pode não ter o "pt-BR" completo: compara só o que não depende do formato da moeda.
const sem = (t) => t.replace(/\s| /g, " ");
const ev = (tipo, titulo, detalhe = {}, autor = null) => ({ tipo, titulo, detalhe, autor, ref_id: "x", quando: "2026-03-01T12:00:00Z" });

test("cada tipo vira uma frase que diz o que aconteceu", () => {
  assert.equal(descreverEvento(ev("mensagem", "Recebida", { texto: "Oi!" })), "Oi!");
  assert.equal(descreverEvento(ev("nota", "Nota", { texto: "ligou de volta" })), "ligou de volta");
  assert.match(descreverEvento(ev("atendimento", "Atendimento", { motivo: "pediu humano", assumida_em: "x" })), /motivo: pediu humano · em atendimento/);
  assert.match(descreverEvento(ev("atendimento", "Atendimento", { encerrada_em: "x" })), /encerrado/);
  assert.match(descreverEvento(ev("atendimento", "Atendimento", {})), /na fila/);

  assert.match(sem(descreverEvento(ev("pedido", "pago", { total: 997, plataforma: "herospark" }))), /Pedido pago · R\$ 997,00 · herospark/);
  assert.match(sem(descreverEvento(ev("pagamento", "estorno", { valor: -200, metodo: "pix" }))), /Estorno de R\$ 200,00 · pix/);
  assert.match(descreverEvento(ev("pagamento", "pagamento", { valor: 100, parcela: 2, total_parcelas: 6 })), /parcela 2\/6/);
  assert.doesNotMatch(descreverEvento(ev("pagamento", "pagamento", { valor: 100, total_parcelas: 1 })), /parcela/);

  assert.equal(descreverEvento(ev("matricula", "Turma 1", { status: "ativa" })), "Matriculada em Turma 1 (cursando)");
  assert.equal(descreverEvento(ev("matricula_concluida", "Turma 1")), "Concluiu Turma 1");
  assert.equal(descreverEvento(ev("nps", "Nota 9", { nota: 9, turma: "Turma 1", comentario: "ótimo" })), "Nota 9 para Turma 1 · “ótimo”");
  assert.equal(descreverEvento(ev("nps", "Nota 3", { nota: 3 })), "Nota 3");

  assert.equal(descreverEvento(ev("tarefa_concluida", "Mandar proposta")), "Concluída: Mandar proposta");
  assert.equal(descreverEvento(ev("indicacao", "Indicou", { outra_pessoa: "Caio", status: "convertida" })), "Indicou Caio · virou venda");
  assert.equal(descreverEvento(ev("indicacao", "Foi indicada", { status: "recebida" })), "Foi indicada · recebida");
  assert.equal(descreverEvento(ev("disparo", "Black Friday", { estado: "enviado" })), "Recebeu o disparo “Black Friday” (enviado)");
});

test("consentimento diz se autorizou ou retirou, e o motivo legal", () => {
  assert.equal(
    descreverEvento(ev("consentimento", "marketing_whatsapp", { concedido: true, base_legal: "consentimento", fonte: "formulario" })),
    "Autorizou: mensagens de marketing por WhatsApp · consentimento · formulario");
  assert.match(descreverEvento(ev("consentimento", "marketing_email", { concedido: false, base_legal: "consentimento" })), /^Retirou a autorização de: e-mails de marketing/);
});

test("jornada e negócio: nomes de gente, não de coluna", () => {
  assert.equal(descreverEvento(ev("papel", "aluno", { motivo: "matricula_ativa" })), "Passou a ser aluno · matricula ativa");
  assert.equal(descreverEvento(ev("papel", "ex_aluno")), "Passou a ser ex-aluno");

  assert.equal(descreverEvento(ev("negocio", "etapa", { etapa: "Proposta", negocio: "Mentoria" })), "Mudou de etapa: Proposta (Mentoria)");
  assert.equal(descreverEvento(ev("negocio", "perdido", { etapa: "Perdido", motivo: "preço", negocio: "Mentoria" })), "Negócio perdido: Perdido · preço (Mentoria)");
  assert.equal(descreverEvento(ev("negocio", "criado", { etapa: "Novo lead" })), "Negócio criado: Novo lead");
  assert.match(sem(descreverEvento(ev("negocio", "valor", { de: 100, para: 150, negocio: "X" }))), /Valor alterado de R\$ 100,00 para R\$ 150,00 \(X\)/);
  assert.equal(descreverEvento(ev("negocio", "tipo-futuro", {})), "tipo-futuro", "tipo que a tela ainda não conhece aparece como veio");
});

test("não quebra com detalhe vazio, ausente ou tipo desconhecido", () => {
  for (const tipo of Object.keys(ROTULO_TIPO)) {
    assert.equal(typeof descreverEvento({ tipo, titulo: "x" }), "string", tipo);
    assert.equal(typeof descreverEvento({ tipo, titulo: "x", detalhe: null }), "string", tipo);
  }
  assert.equal(descreverEvento({ tipo: "que-nao-existe", titulo: "algo" }), "algo");
  assert.equal(descreverEvento({ tipo: "que-nao-existe" }), "");
  assert.equal(hora(null), "");
  assert.match(hora("2026-03-01T12:00:00Z"), /\d{2}\/\d{2}\/\d{2} \d{2}:\d{2}/);
});

test("os filtros cobrem todos os tipos, cada um em um grupo só", () => {
  const todos = Object.keys(ROTULO_TIPO);
  const nos = FILTROS_DA_LINHA.filter(([v]) => v).flatMap(([v]) => v.split(","));
  assert.deepEqual([...nos].sort(), [...todos].sort(), "nenhum tipo fica sem filtro nem aparece em dois");
  assert.equal(FILTROS_DA_LINHA[0][0], "", "o primeiro é 'Tudo'");
});

test("a tela e a API falam dos mesmos tipos", async () => {
  const { TIPOS_DA_LINHA } = await import("../api/_ficha360.js");
  assert.deepEqual([...TIPOS_DA_LINHA].sort(), Object.keys(ROTULO_TIPO).sort());
});
