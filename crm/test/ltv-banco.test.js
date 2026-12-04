// banco/05-ltv.sql num Postgres de verdade (PGlite): LTV, matrícula,
// consentimento por finalidade e as regras de LGPD (mesclar e anonimizar).
//
// Um PGlite para o arquivo inteiro (cada instância é um Postgres em WASM).
// Cada teste cria os próprios contatos, então a ordem não importa.

import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

const arquivo = (nome) => readFileSync(new URL(`../banco/${nome}`, import.meta.url), "utf8");

let pg;
let A; // a Ousadia
let B; // outra empresa, para provar o isolamento
let funilId;
let etapaId;
let seq = 0;

const q = async (sql, params) => (await pg.query(sql, params)).rows;
const um = async (sql, params) => (await q(sql, params))[0];

before(async () => {
  pg = new PGlite({ extensions: { pgcrypto, uuid_ossp } });
  for (const f of ["00-base", "01-esquema", "02-ousadia", "03-permissoes", "04-semente-ousadia", "05-ltv", "03-permissoes"]) {
    await pg.exec(arquivo(`${f}.sql`));
  }
  A = (await um(`select id from clientes where slug = 'ousadia'`)).id;
  B = (await um(`insert into clientes (nome, slug) values ('Outra', 'outra') returning id`)).id;
  funilId = (await um(`select id from crm_funis where cliente_id = $1 order by ordem limit 1`, [A])).id;
  etapaId = (await um(`select id from crm_etapas where funil_id = $1 order by ordem limit 1`, [funilId])).id;
});

after(async () => { await pg.close(); });

async function contato(extra = {}, cliente = A) {
  seq += 1;
  const c = {
    nome: `Pessoa ${seq}`, telefone_e164: `+55919000${String(seq).padStart(5, "0")}`,
    email: `pessoa${seq}@exemplo.com`, ...extra,
  };
  return (await um(
    `insert into contatos (cliente_id, telefone_e164, nome, email, opt_out) values ($1, $2, $3, $4, $5) returning *`,
    [cliente, c.telefone_e164, c.nome, c.email, c.opt_out ?? false],
  ));
}

async function produto(tipo = "curso", cliente = A) {
  seq += 1;
  return (await um(
    `insert into crm_produtos (cliente_id, nome, valor, tipo) values ($1, $2, 997, $3) returning *`,
    [cliente, `Produto ${seq}`, tipo],
  ));
}

async function turma(produtoId, status = "em_andamento") {
  seq += 1;
  return (await um(
    `insert into crm_turmas (cliente_id, produto_id, nome, status) values ($1, $2, $3, $4) returning *`,
    [A, produtoId, `Turma ${seq}`, status],
  ));
}

const consentir = (c, finalidade, concedido, fonte = "teste") => q(
  `insert into crm_consentimentos (cliente_id, contato_id, finalidade, base_legal, concedido, fonte)
   values ($1, $2, $3, 'consentimento', $4, $5)`,
  [c.cliente_id, c.id, finalidade, concedido, fonte],
);

const tem = async (c, finalidade) =>
  (await um(`select crm_tem_consentimento($1, $2) as v`, [c.id, finalidade])).v;

// crm_registrar_venda por nome de argumento, do jeito que o PostgREST chama.
const NOMES = { cliente: "p_cliente", contato: "p_contato", valor: "p_valor", plataforma: "p_plataforma",
  id: "p_id_externo", produto: "p_produto", em: "p_pago_em", turma: "p_turma", metodo: "p_metodo",
  taxa: "p_taxa", negocio: "p_negocio", ator: "p_ator" };
async function venda(o) {
  const dados = { cliente: A, plataforma: "x", ...o };
  const chaves = Object.keys(dados).filter((k) => dados[k] !== undefined);
  const lista = chaves.map((k, i) => `${NOMES[k]} => $${i + 1}${["valor", "taxa"].includes(k) ? "::numeric" : ""}`);
  return (await um(`select crm_registrar_venda(${lista.join(", ")}) as id`, chaves.map((k) => dados[k]))).id;
}

const ltv = (c) => um(`select * from crm_contato_ltv where contato_id = $1`, [c.id]);
const papeis = (c) => um(`select * from crm_contato_papeis where contato_id = $1`, [c.id]);

test("rodar o 05 de novo não muda nada nem dá erro", async () => {
  const antes = await um(`select count(*)::int as n from pg_tables where schemaname = 'public'`);
  await pg.exec(arquivo("05-ltv.sql"));
  await pg.exec(arquivo("03-permissoes.sql"));
  const depois = await um(`select count(*)::int as n from pg_tables where schemaname = 'public'`);
  assert.equal(depois.n, antes.n);
});

// ---------------------------------------------------------------------------
// Consentimento

test("consentimento: grant e revogação na mesma transação não empatam", async () => {
  const c = await contato();
  await q(
    `insert into crm_consentimentos (cliente_id, contato_id, finalidade, base_legal, concedido, fonte, registrado_em)
     values ($1, $2, 'marketing_email', 'consentimento', true, 'form', '2026-01-01T12:00:00Z'),
            ($1, $2, 'marketing_email', 'consentimento', false, 'form', '2026-01-01T12:00:00Z')`,
    [c.cliente_id, c.id],
  );
  assert.equal(await tem(c, "marketing_email"), false, "vale a última gravada, não a sorte");
  assert.equal(await tem(c, "marketing_whatsapp"), false, "sem registro não há consentimento");
});

test("consentimento: é prova, não aceita UPDATE nem DELETE", async () => {
  const c = await contato();
  await consentir(c, "marketing_email", true);
  await assert.rejects(q(`update crm_consentimentos set concedido = false where contato_id = $1`, [c.id]), /somente inserção/);
  await assert.rejects(q(`delete from crm_consentimentos where contato_id = $1`, [c.id]), /somente inserção/);
});

test("consentimento: de um contato não vale para outra empresa", async () => {
  const c = await contato();
  await assert.rejects(
    q(`insert into crm_consentimentos (cliente_id, contato_id, finalidade, base_legal, concedido, fonte)
       values ($1, $2, 'marketing_email', 'consentimento', true, 'x')`, [B, c.id]),
    /foreign key|viola/i,
  );
});

test("opt_out e consentimento de WhatsApp andam juntos", async () => {
  const c = await contato();
  assert.equal(c.opt_out, false);

  await consentir(c, "marketing_whatsapp", false, "formulario");
  assert.equal((await um(`select opt_out from contatos where id = $1`, [c.id])).opt_out, true, "revogar liga o opt_out");

  await consentir(c, "marketing_whatsapp", true, "formulario");
  assert.equal((await um(`select opt_out from contatos where id = $1`, [c.id])).opt_out, false, "conceder desliga");

  // "SAIR" pelo caminho antigo vira linha de revogação
  await q(`update contatos set opt_out = true where id = $1`, [c.id]);
  assert.equal(await tem(c, "marketing_whatsapp"), false);
  const ultima = await um(`select fonte, concedido from crm_consentimentos
    where contato_id = $1 order by registrado_em desc, seq desc limit 1`, [c.id]);
  assert.deepEqual({ ...ultima }, { fonte: "opt_out", concedido: false });

  // e quem já nasce com opt_out também
  const sai = await contato({ opt_out: true });
  assert.equal(await tem(sai, "marketing_whatsapp"), false);
  const n = await um(`select count(*)::int as n from crm_consentimentos where contato_id = $1`, [sai.id]);
  assert.equal(n.n, 1);
});

test("opt_out repetido não enche o histórico de linhas", async () => {
  const c = await contato();
  await q(`update contatos set opt_out = true where id = $1`, [c.id]);
  await q(`update contatos set nome = 'Outro nome' where id = $1`, [c.id]);
  await q(`update contatos set opt_out = true where id = $1`, [c.id]);
  const n = await um(`select count(*)::int as n from crm_consentimentos where contato_id = $1`, [c.id]);
  assert.equal(n.n, 1);
});

// ---------------------------------------------------------------------------
// Venda, LTV e matrícula

test("venda: pedido, pagamento e matrícula saem de uma chamada só, e repetir não duplica", async () => {
  const c = await contato();
  const p = await produto();
  const t = await turma(p.id);
  assert.equal((await papeis(c)).lead, true, "antes de comprar é lead");

  const dados = { contato: c.id, produto: p.id, valor: 997, plataforma: "herospark", id: "TX-1",
    em: "2026-03-10T15:00:00Z", turma: t.id, metodo: "pix", taxa: 49.9, ator: "webhook" };
  const primeira = await venda(dados);
  const segunda = await venda(dados);
  assert.equal(segunda, primeira, "a mesma venda devolve o mesmo pedido");

  const cont = await um(`select (select count(*) from crm_pedidos where contato_id = $1)::int as pedidos,
    (select count(*) from crm_pagamentos pg join crm_pedidos p on p.id = pg.pedido_id where p.contato_id = $1)::int as pagamentos,
    (select count(*) from crm_matriculas where contato_id = $1)::int as matriculas`, [c.id]);
  assert.deepEqual({ ...cont }, { pedidos: 1, pagamentos: 1, matriculas: 1 });

  const v = await ltv(c);
  assert.equal(v.ltv_bruto, "997.00");
  assert.equal(v.ltv_liquido, "947.10");
  assert.equal(v.pedidos_pagos, 1);

  const pap = await papeis(c);
  assert.equal(pap.aluno, true);
  assert.equal(pap.lead, false);

  const jornada = (await q(`select etapa from crm_jornada where contato_id = $1 order by id`, [c.id])).map((r) => r.etapa);
  assert.deepEqual(jornada, ["lead", "aluno"]);

  const aud = await um(`select ator from crm_auditoria where tabela = 'crm_pedidos' and registro_id = $1`, [primeira]);
  assert.equal(aud.ator, "webhook", "a auditoria sabe quem pediu");
});

test("venda: contato de outra empresa, mesclado ou anonimizado é recusado", async () => {
  const c = await contato({}, B);
  const p = await produto();
  await assert.rejects(
    venda({ contato: c.id, produto: p.id, valor: 100, id: "ALHEIO" }),
    /não existe, foi mesclado ou anonimizado/,
  );
  const nenhum = await um(`select count(*)::int as n from crm_pedidos where id_externo = 'ALHEIO'`);
  assert.equal(nenhum.n, 0);
});

test("venda: produto de outra empresa é recusado pelo banco", async () => {
  const c = await contato();
  const alheio = await produto("curso", B);
  await assert.rejects(
    venda({ contato: c.id, produto: alheio.id, valor: 100, id: "PROD-ALHEIO" }),
    /foreign key|viola/i,
  );
});

test("venda de produto ainda não cadastrado entra no LTV mesmo sem item", async () => {
  const c = await contato();
  const pedido = await venda({ contato: c.id, valor: 150, plataforma: "herospark", id: "SEM-PRODUTO" });
  assert.ok(pedido);
  assert.equal((await ltv(c)).ltv_bruto, "150.00");
  const itens = await um(`select count(*)::int as n from crm_pedido_itens where pedido_id = $1`, [pedido]);
  assert.equal(itens.n, 0);
  assert.equal(await venda({ contato: c.id, valor: 150, plataforma: "herospark", id: "SEM-PRODUTO" }), pedido,
    "repetir devolve o mesmo");
});

test("reembolso: estorna, tira do LTV, cancela a matrícula e repetir não estorna duas vezes", async () => {
  const c = await contato();
  const p = await produto();
  const t = await turma(p.id);
  await venda({ contato: c.id, produto: p.id, valor: 500, plataforma: "herospark", id: "TX-R1", turma: t.id });

  const pedido = (await um(`select crm_registrar_estorno($1, 'herospark', 'TX-R1') as id`, [A])).id;
  assert.ok(pedido);
  await um(`select crm_registrar_estorno($1, 'herospark', 'TX-R1')`, [A]);

  const v = await ltv(c);
  assert.equal(v.ltv_bruto, "0.00");
  const mov = await q(`select tipo, valor from crm_pagamentos where pedido_id = $1 order by pago_em, tipo`, [pedido]);
  assert.equal(mov.length, 2, "um pagamento e um estorno");
  assert.ok(mov.some((m) => m.tipo === "estorno" && m.valor === "-500.00"));
  assert.equal((await um(`select status from crm_pedidos where id = $1`, [pedido])).status, "reembolsado");
  assert.equal((await um(`select status from crm_matriculas where contato_id = $1`, [c.id])).status, "cancelada");

  assert.equal((await um(`select crm_registrar_estorno($1, 'herospark', 'NUNCA-VENDEU') as id`, [A])).id, null);
});

test("recomprar depois de cancelar reativa a matrícula", async () => {
  const c = await contato();
  const p = await produto();
  const t = await turma(p.id);
  await venda({ contato: c.id, produto: p.id, valor: 300, id: "TX-RE1", turma: t.id });
  await um(`select crm_registrar_estorno($1,'x','TX-RE1')`, [A]);
  await venda({ contato: c.id, produto: p.id, valor: 300, id: "TX-RE2", turma: t.id });
  assert.equal((await um(`select status from crm_matriculas where contato_id = $1`, [c.id])).status, "ativa");
  assert.equal((await ltv(c)).ltv_bruto, "300.00");
});

test("concluir a matrícula faz do aluno um ex-aluno, e o contrato ativo faz um cliente", async () => {
  const c = await contato();
  const p = await produto();
  const t = await turma(p.id);
  await venda({ contato: c.id, produto: p.id, valor: 100, id: "TX-C1", turma: t.id });
  await q(`update crm_matriculas set status = 'concluida', concluida_em = now() where contato_id = $1`, [c.id]);
  let pap = await papeis(c);
  assert.equal(pap.aluno, false);
  assert.equal(pap.ex_aluno, true);

  const servico = await produto("servico");
  await q(`insert into crm_contratos (cliente_id, contato_id, produto_id, valor_mensal, inicio, status)
           values ($1, $2, $3, 2500, '2026-04-01', 'ativo')`, [A, c.id, servico.id]);
  pap = await papeis(c);
  assert.equal(pap.cliente, true);
  const etapas = (await q(`select etapa from crm_jornada where contato_id = $1 order by id`, [c.id])).map((r) => r.etapa);
  assert.deepEqual(etapas, ["lead", "aluno", "ex_aluno", "cliente"]);
});

test("pagamento: estorno positivo e pagamento negativo são recusados", async () => {
  const c = await contato();
  const p = await produto();
  const pedido = await venda({ contato: c.id, produto: p.id, valor: 100, id: "TX-P1" });
  await assert.rejects(q(`insert into crm_pagamentos (cliente_id, pedido_id, tipo, valor, pago_em)
    values ($1, $2, 'estorno', 10, now())`, [A, pedido]), /check/i);
  await assert.rejects(q(`insert into crm_pagamentos (cliente_id, pedido_id, tipo, valor, pago_em)
    values ($1, $2, 'pagamento', -10, now())`, [A, pedido]), /check/i);
});

// ---------------------------------------------------------------------------
// Depoimento, memória da IA, mensagem sugerida, indicação

test("depoimento: só é publicado com consentimento, e revogar despublica", async () => {
  const c = await contato();
  await assert.rejects(
    q(`insert into crm_depoimentos (cliente_id, contato_id, texto, publicado) values ($1, $2, 'Ótimo', true)`, [A, c.id]),
    /check|consentimento/i,
  );

  await consentir(c, "depoimento_publico", true);
  const cons = await um(`select id from crm_consentimentos where contato_id = $1`, [c.id]);
  const d = await um(`insert into crm_depoimentos (cliente_id, contato_id, texto, consentimento_id, publicado)
    values ($1, $2, 'Ótimo', $3, true) returning *`, [A, c.id, cons.id]);
  assert.equal(d.publicado, true);

  await consentir(c, "depoimento_publico", false);
  assert.equal((await um(`select publicado from crm_depoimentos where id = $1`, [d.id])).publicado, false);
  await assert.rejects(q(`update crm_depoimentos set publicado = true where id = $1`, [d.id]), /revogado|consentimento/i);
});

test("memória da IA: só para quem consentiu", async () => {
  const c = await contato();
  const sql = `insert into crm_memoria_ia (cliente_id, contato_id, resumo, ate_interacao_em) values ($1, $2, 'gosta de café', now())`;
  await assert.rejects(q(sql, [A, c.id]), /sem consentimento para perfilamento_ia/);
  await consentir(c, "perfilamento_ia", true);
  await q(sql, [A, c.id]);
  await consentir(c, "perfilamento_ia", false);
  await assert.rejects(q(`update crm_memoria_ia set resumo = 'novo' where contato_id = $1`, [c.id]), /sem consentimento/);
});

test("mensagem sugerida: marketing só sai com consentimento do canal e aprovação de uma pessoa", async () => {
  const c = await contato();
  const nova = await um(`insert into crm_mensagens_sugeridas (cliente_id, contato_id, canal, finalidade, conteudo)
    values ($1, $2, 'whatsapp', 'marketing', 'Oferta!') returning *`, [A, c.id]);

  const enviar = (aprovada) => q(
    `update crm_mensagens_sugeridas set status = 'enviada', enviado_em = now()
       ${aprovada ? ", aprovado_por = 'Ana', aprovado_em = now()" : ""} where id = $1`, [nova.id]);

  // aprovada por uma pessoa, mas o contato nunca consentiu: o banco recusa
  await assert.rejects(enviar(true), /sem consentimento para marketing_whatsapp/);

  // com consentimento, mas sem ninguém ter aprovado: também recusa
  await consentir(c, "marketing_whatsapp", true);
  await assert.rejects(enviar(false), /check/i);

  await enviar(true);
  assert.equal((await um(`select status from crm_mensagens_sugeridas where id = $1`, [nova.id])).status, "enviada");
});

test("indicação: marca quem indicou na ficha e faz do indicador um parceiro, uma vez só", async () => {
  const indicador = await contato();
  const a = await contato();
  const b = await contato();
  await q(`insert into crm_indicacoes (cliente_id, indicador_id, indicado_id) values ($1, $2, $3)`, [A, indicador.id, a.id]);
  await q(`insert into crm_indicacoes (cliente_id, indicador_id, indicado_id) values ($1, $2, $3)`, [A, indicador.id, b.id]);
  assert.equal((await um(`select indicado_por_id from contatos where id = $1`, [a.id])).indicado_por_id, indicador.id);
  assert.equal((await papeis(indicador)).parceiro, true);
  const n = await um(`select count(*)::int as n from crm_jornada where contato_id = $1 and etapa = 'parceiro'`, [indicador.id]);
  assert.equal(n.n, 1);

  await assert.rejects(q(`insert into crm_indicacoes (cliente_id, indicador_id, indicado_id) values ($1, $2, $3)`, [A, b.id, a.id]), /unique|duplicate/i,
    "cada lead tem um indicador");
  await assert.rejects(q(`insert into crm_indicacoes (cliente_id, indicador_id, indicado_id) values ($1, $2, $2)`, [A, b.id]), /check/i);
});

// ---------------------------------------------------------------------------
// Mesclar

async function negocioDe(c, titulo = "Negócio") {
  return um(`insert into crm_negocios (cliente_id, funil_id, etapa_id, contato_id, titulo, telefone)
    values ($1, $2, $3, $4, $5, $6) returning *`, [A, funilId, etapaId, c.id, titulo, c.telefone_e164]);
}

test("mesclar: leva negócios, notas, consentimento e compras para o destino sem mexer na empresa", async () => {
  const origem = await contato({ email: "mae@exemplo.com" });
  const destino = await contato({ email: null });
  await q(`update contatos set cidade = 'Belém', etiquetas = array['aluno'] where id = $1`, [origem.id]);
  await q(`update contatos set etiquetas = array['vip'] where id = $1`, [destino.id]);
  const neg = await negocioDe(origem);
  await q(`insert into crm_notas (cliente_id, contato_id, texto) values ($1, $2, 'oi')`, [A, origem.id]);
  await consentir(origem, "marketing_email", true);
  const p = await produto();
  await venda({ contato: origem.id, produto: p.id, valor: 200, id: "TX-M1" });
  await consentir(origem, "marketing_whatsapp", false);   // saiu da lista no WhatsApp

  await q(`select crm_mesclar_contatos($1, $2, $3, 'Ana')`, [A, origem.id, destino.id]);

  assert.equal((await um(`select contato_id, cliente_id from crm_negocios where id = $1`, [neg.id])).contato_id, destino.id);
  assert.equal((await um(`select cliente_id from crm_negocios where id = $1`, [neg.id])).cliente_id, A, "a empresa não muda");
  assert.equal((await um(`select count(*)::int as n from crm_notas where contato_id = $1`, [destino.id])).n, 1);
  assert.equal(await tem(destino, "marketing_email"), true, "o histórico de consentimento vai junto");
  assert.equal((await ltv(destino)).ltv_bruto, "200.00");
  assert.equal(await um(`select 1 as x from crm_contato_ltv where contato_id = $1`, [origem.id]), undefined, "a ficha mesclada sai do LTV");

  const d = await um(`select * from contatos where id = $1`, [destino.id]);
  assert.equal(d.email, "mae@exemplo.com", "herda o que faltava");
  assert.equal(d.cidade, "Belém");
  assert.deepEqual([...d.etiquetas].sort(), ["aluno", "vip"]);
  assert.equal(d.opt_out, true, "quem saiu da lista numa ficha continua fora");
  assert.deepEqual(d.campos.telefones_extras, [origem.telefone_e164]);

  const o = await um(`select mesclado_em_id from contatos where id = $1`, [origem.id]);
  assert.equal(o.mesclado_em_id, destino.id);
  assert.equal((await um(`select crm_contato_vivo($1) as id`, [origem.id])).id, destino.id);
  assert.equal((await um(`select crm_contato_vivo($1) as id`, [destino.id])).id, destino.id);

  const aud = await um(`select ator, depois from crm_auditoria where acao = 'merge' and registro_id = $1`, [origem.id]);
  assert.equal(aud.ator, "Ana");
  assert.equal(aud.depois.destino, destino.id);
});

test("mesclar: recusa ficha de outra empresa, ficha já mesclada e ficha igual", async () => {
  const a = await contato();
  const b = await contato();
  const alheio = await contato({}, B);
  await assert.rejects(q(`select crm_mesclar_contatos($1, $2, $2)`, [A, a.id]), /iguais/);
  await assert.rejects(q(`select crm_mesclar_contatos($1, $2, $3)`, [A, a.id, alheio.id]), /mesmo cliente/);
  await q(`select crm_mesclar_contatos($1, $2, $3)`, [A, a.id, b.id]);
  await assert.rejects(q(`select crm_mesclar_contatos($1, $2, $3)`, [A, a.id, b.id]), /fichas ativas/);
});

test("mesclar: score repetido é descartado, mas matrícula na mesma turma aborta e não perde nada", async () => {
  const origem = await contato();
  const destino = await contato();
  for (const c of [origem, destino]) {
    await q(`insert into crm_scores (cliente_id, contato_id, tipo, valor) values ($1, $2, 'fit', 50)`, [A, c.id]);
  }
  await q(`select crm_mesclar_contatos($1, $2, $3)`, [A, origem.id, destino.id]);
  assert.equal((await um(`select count(*)::int as n from crm_scores where contato_id = $1`, [destino.id])).n, 1);

  const o2 = await contato();
  const d2 = await contato();
  const p = await produto();
  const t = await turma(p.id);
  for (const c of [o2, d2]) {
    await q(`insert into crm_matriculas (cliente_id, contato_id, turma_id) values ($1, $2, $3)`, [A, c.id, t.id]);
  }
  await assert.rejects(q(`select crm_mesclar_contatos($1, $2, $3)`, [A, o2.id, d2.id]), /unique|duplicate/i);
  const intacta = await um(`select mesclado_em_id from contatos where id = $1`, [o2.id]);
  assert.equal(intacta.mesclado_em_id, null, "tudo foi desfeito");
  assert.equal((await um(`select count(*)::int as n from crm_matriculas where contato_id = $1`, [o2.id])).n, 1);
});

test("mesclar: não deixa a variável de manutenção ligada para as próximas gravações", async () => {
  const a = await contato();
  const b = await contato();
  await q(`select crm_mesclar_contatos($1, $2, $3)`, [A, a.id, b.id]);
  await consentir(b, "marketing_email", true);
  await assert.rejects(q(`update crm_consentimentos set concedido = false where contato_id = $1`, [b.id]), /somente inserção/);
});

// ---------------------------------------------------------------------------
// Anonimizar

test("anonimizar: apaga o que identifica, guarda os números e o histórico de consentimento", async () => {
  const c = await contato({ email: "fulana@exemplo.com" });
  await q(`update contatos set documento = '123.456.789-00', empresa = 'Loja da Fulana', dor = 'sem clientes', cidade = 'Belém', uf = 'PA' where id = $1`, [c.id]);
  const neg = await negocioDe(c, "Fulana - mentoria");
  await q(`update crm_negocios set email = 'fulana@exemplo.com', observacoes = 'tem 2 filhos' where id = $1`, [neg.id]);
  await q(`insert into crm_notas (cliente_id, negocio_id, contato_id, texto) values ($1, $2, $3, 'ligou chorando')`, [A, neg.id, c.id]);
  await q(`insert into crm_tarefas (cliente_id, negocio_id, contato_id, titulo, descricao) values ($1, $2, $3, 'Ligar para Fulana', 'casa dela')`, [A, neg.id, c.id]);
  const conv = await um(`insert into conversas (cliente_id, telefone, contato, nome_contato) values ($1, $2, $2, 'Fulana') returning id`, [A, c.telefone_e164]);
  await q(`insert into mensagens (conversa_id, papel, conteudo) values ($1, 'user', to_jsonb('meu CPF é 123'::text))`, [conv.id]);
  await q(`insert into vendas_eventos (cliente_id, bruto, email, telefone, nome, status_venda, valor)
           values ($1, '{"cpf":"123"}', 'fulana@exemplo.com', $2, 'Fulana', 'aprovada', 997)`, [A, c.telefone_e164]);
  await consentir(c, "marketing_email", true);
  await consentir(c, "perfilamento_ia", true);
  await q(`insert into crm_memoria_ia (cliente_id, contato_id, resumo, ate_interacao_em) values ($1, $2, 'filha doente', now())`, [A, c.id]);
  const p = await produto();
  const t = await turma(p.id, "concluida");
  await q(`insert into crm_nps (cliente_id, contato_id, turma_id, nota, comentario)
           values ($1, $2, $3, 9, 'amei, moro na rua X')`, [A, c.id, t.id]);
  await q(`insert into crm_resultados (cliente_id, contato_id, descricao, metrica)
           values ($1, $2, 'dobrou o faturamento da Loja da Fulana', 'faturamento')`, [A, c.id]);
  await venda({ contato: c.id, produto: p.id, valor: 997, plataforma: "herospark", id: "TX-LGPD" });

  await q(`select crm_anonimizar_contato($1, $2, 'Ana')`, [A, c.id]);
  await q(`select crm_anonimizar_contato($1, $2, 'Ana')`, [A, c.id]);   // de novo não quebra

  const f = await um(`select * from contatos where id = $1`, [c.id]);
  assert.equal(f.nome, "Anonimizado");
  assert.equal(f.email, null);
  assert.equal(f.documento, null);
  assert.equal(f.empresa, null);
  assert.equal(f.cidade, null);
  assert.equal(f.dor, null);
  assert.ok(f.telefone_e164.startsWith("anonimizado:"));
  assert.equal(f.opt_out, true);
  assert.ok(f.anonimizado_em);

  const n = await um(`select titulo, email, observacoes from crm_negocios where id = $1`, [neg.id]);
  assert.deepEqual({ ...n }, { titulo: "[anonimizado]", email: null, observacoes: null });
  assert.equal((await um(`select texto from crm_notas where contato_id = $1`, [c.id])).texto, "[anonimizado]");
  assert.equal((await um(`select titulo from crm_tarefas where contato_id = $1`, [c.id])).titulo, "[anonimizado]");
  const m = await um(`select conteudo from mensagens where conversa_id = $1`, [conv.id]);
  assert.equal(m.conteudo, "[anonimizado]");
  const cv = await um(`select nome_contato, telefone from conversas where id = $1`, [conv.id]);
  assert.deepEqual({ ...cv }, { nome_contato: "Anonimizado", telefone: null });
  const ve = await um(`select bruto, email, nome, valor from vendas_eventos where cliente_id = $1 and status_venda = 'aprovada' order by recebido_em desc limit 1`, [A]);
  assert.deepEqual({ bruto: ve.bruto, email: ve.email, nome: ve.nome, valor: ve.valor }, { bruto: {}, email: null, nome: null, valor: "997.00" });
  assert.equal((await um(`select count(*)::int as n from crm_memoria_ia where contato_id = $1`, [c.id])).n, 0);
  assert.equal((await um(`select comentario from crm_nps where contato_id = $1`, [c.id])).comentario, null);
  const res = await um(`select descricao, metrica from crm_resultados where contato_id = $1`, [c.id]);
  assert.deepEqual({ ...res }, { descricao: "[anonimizado]", metrica: null });

  // o dinheiro e a prova ficam
  assert.equal((await ltv(c)).ltv_bruto, "997.00");
  assert.equal(await tem(c, "marketing_email"), true, "o consentimento que existia continua registrado");
  const revoga = await um(`select concedido from crm_consentimentos where contato_id = $1 and finalidade = 'marketing_whatsapp' order by seq desc limit 1`, [c.id]);
  assert.equal(revoga.concedido, false, "e a pessoa fica fora das mensagens");
  assert.equal(await um(`select 1 as x from crm_contato_papeis where contato_id = $1`, [c.id]), undefined, "some das visões de pessoas");

  const aud = await um(`select ator from crm_auditoria where acao = 'anonimizar' and registro_id = $1 order by id limit 1`, [c.id]);
  assert.equal(aud.ator, "Ana");
});

test("anonimizar: leva junto as fichas que foram mescladas nela", async () => {
  const origem = await contato({ email: "velho@exemplo.com" });
  const destino = await contato();
  await q(`select crm_mesclar_contatos($1, $2, $3)`, [A, origem.id, destino.id]);
  await q(`select crm_anonimizar_contato($1, $2)`, [A, destino.id]);
  const o = await um(`select nome, email, anonimizado_em from contatos where id = $1`, [origem.id]);
  assert.equal(o.nome, "Anonimizado");
  assert.equal(o.email, null);
  assert.ok(o.anonimizado_em);
});

test("anonimizar: ficha de outra empresa não é tocada", async () => {
  const alheio = await contato({}, B);
  await assert.rejects(q(`select crm_anonimizar_contato($1, $2)`, [A, alheio.id]), /não existe/);
  assert.notEqual((await um(`select nome from contatos where id = $1`, [alheio.id])).nome, "Anonimizado");
});

// ---------------------------------------------------------------------------
// Isolamento e estrutura

test("a auditoria é imutável e toda tabela nova tem RLS e nenhuma política", async () => {
  const c = await contato();
  const p = await produto();
  await venda({ contato: c.id, produto: p.id, valor: 10, id: "TX-AUD" });
  await assert.rejects(q(`delete from crm_auditoria`), /somente inserção/);
  await assert.rejects(q(`update crm_auditoria set ator = 'x'`), /somente inserção/);

  const semRls = await q(`select c.relname from pg_class c join pg_namespace s on s.oid = c.relnamespace
    where s.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
  assert.deepEqual(semRls, []);
  const politicas = await um(`select count(*)::int as n from pg_policies where schemaname = 'public'`);
  assert.equal(politicas.n, 0);
});

test("o anon não enxerga as tabelas novas e o service_role sim", async () => {
  await pg.exec("set role anon");
  try {
    // Nem enxerga o esquema: "não existe" é ainda menos do que "sem permissão".
    await assert.rejects(pg.query("select * from crm_pedidos"), /permission denied|does not exist/);
    await assert.rejects(pg.query("select crm_tem_consentimento(gen_random_uuid(), 'marketing_email')"), /permission denied|does not exist/);
  } finally {
    await pg.exec("reset role");
  }
  await pg.exec("set role service_role");
  try {
    const r = await pg.query("select count(*)::int as n from crm_contato_ltv");
    assert.ok(r.rows[0].n >= 0);
  } finally {
    await pg.exec("reset role");
  }
});

// ---------------------------------------------------------------------------
// Ações da equipe sobre a ficha (painel)

test("consentimento pelo painel: grava com o autor, vira linha nova e mexe no opt_out do WhatsApp", async () => {
  const c = await contato();
  const id = (await um(
    `select crm_registrar_consentimento(p_cliente => $1, p_contato => $2, p_finalidade => 'marketing_whatsapp',
       p_concedido => true, p_evidencia => '  print da conversa  ', p_ator => 'Ana') as id`, [A, c.id])).id;
  assert.ok(id);
  const linha = await um(`select * from crm_consentimentos where id = $1`, [id]);
  assert.equal(linha.fonte, "painel");
  assert.equal(linha.registrado_por, "Ana");
  assert.equal(linha.evidencia, "print da conversa", "a evidência é aparada");
  assert.equal(await tem(c, "marketing_whatsapp"), true);

  await um(`select crm_registrar_consentimento($1, $2, 'marketing_whatsapp', false, 'consentimento', 'painel', null, 'Ana') as id`, [A, c.id]);
  assert.equal(await tem(c, "marketing_whatsapp"), false);
  assert.equal((await um(`select opt_out from contatos where id = $1`, [c.id])).opt_out, true, "revogar liga o opt_out");
  const n = await um(`select count(*)::int as n from crm_consentimentos where contato_id = $1`, [c.id]);
  assert.equal(n.n, 2, "cada chamada é uma linha, o histórico fica");
});

test("consentimento pelo painel: finalidade inválida, contato de outra empresa, mesclado ou anonimizado são recusados", async () => {
  const c = await contato();
  await assert.rejects(
    um(`select crm_registrar_consentimento($1, $2, 'qualquer_coisa', true)`, [A, c.id]), /finalidade_check/);
  const alheio = await contato({}, B);
  await assert.rejects(
    um(`select crm_registrar_consentimento($1, $2, 'marketing_email', true)`, [A, alheio.id]), /não existe, foi mesclado ou anonimizado/);

  const origem = await contato();
  await um(`select crm_mesclar_contatos($1, $2, $3, 'teste')`, [A, origem.id, c.id]);
  await assert.rejects(
    um(`select crm_registrar_consentimento($1, $2, 'marketing_email', true)`, [A, origem.id]), /não existe, foi mesclado ou anonimizado/);

  const some = await contato();
  await um(`select crm_anonimizar_contato($1, $2, 'teste')`, [A, some.id]);
  await assert.rejects(
    um(`select crm_registrar_consentimento($1, $2, 'marketing_email', true)`, [A, some.id]), /não existe, foi mesclado ou anonimizado/);
});

test("matricular à mão: cria a matrícula, vira aluno, repetir devolve a mesma e a auditoria leva o autor", async () => {
  const c = await contato();
  const t = await turma((await produto()).id, "planejada");
  const m1 = (await um(`select crm_matricular($1, $2, $3, 'Bia') as id`, [A, c.id, t.id])).id;
  const m2 = (await um(`select crm_matricular($1, $2, $3, 'Bia') as id`, [A, c.id, t.id])).id;
  assert.equal(m1, m2);

  const m = await um(`select * from crm_matriculas where id = $1`, [m1]);
  assert.equal(m.status, "ativa");
  assert.equal(m.pedido_item_id, null, "sem item = bolsa ou cortesia");
  assert.equal((await papeis(c)).aluno, true);
  assert.equal((await um(`select ator from crm_auditoria where tabela = 'crm_matriculas' and registro_id = $1`, [m1])).ator, "Bia");
});

test("matricular à mão: turma encerrada ou de outra empresa é recusada; desistente volta a ativo", async () => {
  const c = await contato();
  const p = await produto();
  await assert.rejects(
    um(`select crm_matricular($1, $2, $3)`, [A, c.id, (await turma(p.id, "concluida")).id]), /não existe ou já terminou/);
  await assert.rejects(
    um(`select crm_matricular($1, $2, $3)`, [A, c.id, (await turma(p.id, "cancelada")).id]), /não existe ou já terminou/);
  await assert.rejects(
    um(`select crm_matricular($1, $2, $3)`, [B, (await contato({}, B)).id, (await turma(p.id)).id]), /não existe ou já terminou/);

  const t = await turma(p.id);
  const m = (await um(`select crm_matricular($1, $2, $3) as id`, [A, c.id, t.id])).id;
  await um(`select crm_mudar_matricula($1, $2, 'desistente')`, [A, m]);
  const de_novo = (await um(`select crm_matricular($1, $2, $3) as id`, [A, c.id, t.id])).id;
  assert.equal(de_novo, m, "é a mesma matrícula");
  assert.equal((await um(`select status from crm_matriculas where id = $1`, [m])).status, "ativa");
});

test("mudar matrícula: concluir marca a data e faz do aluno um ex-aluno; reativar limpa a data", async () => {
  const c = await contato();
  const t = await turma((await produto()).id);
  const m = (await um(`select crm_matricular($1, $2, $3) as id`, [A, c.id, t.id])).id;

  await um(`select crm_mudar_matricula($1, $2, 'concluida', 'Bia')`, [A, m]);
  let linha = await um(`select status, concluida_em from crm_matriculas where id = $1`, [m]);
  assert.equal(linha.status, "concluida");
  assert.ok(linha.concluida_em);
  const p = await papeis(c);
  assert.equal(p.ex_aluno, true);
  assert.equal(p.aluno, false);
  assert.equal((await um(`select count(*)::int as n from crm_jornada where contato_id = $1 and etapa = 'ex_aluno'`, [c.id])).n, 1);

  await um(`select crm_mudar_matricula($1, $2, 'ativa')`, [A, m]);
  linha = await um(`select status, concluida_em from crm_matriculas where id = $1`, [m]);
  assert.equal(linha.status, "ativa");
  assert.equal(linha.concluida_em, null);
});

test("mudar matrícula: estado inválido e matrícula de outra empresa são recusados", async () => {
  const c = await contato();
  const m = (await um(`select crm_matricular($1, $2, $3) as id`, [A, c.id, (await turma((await produto()).id)).id])).id;
  await assert.rejects(um(`select crm_mudar_matricula($1, $2, 'sumiu')`, [A, m]), /Estado de matrícula inválido/);
  await assert.rejects(um(`select crm_mudar_matricula($1, $2, 'ativa')`, [B, m]), /não existe/);
});

test("NPS: só de quem está matriculado, de 0 a 10, e responder de novo corrige", async () => {
  const c = await contato();
  const t = await turma((await produto()).id);
  await assert.rejects(um(`select crm_registrar_nps($1, $2, $3, 9)`, [A, c.id, t.id]), /não está matriculado/);

  await um(`select crm_matricular($1, $2, $3)`, [A, c.id, t.id]);
  const id1 = (await um(`select crm_registrar_nps($1, $2, $3, 9, '  ótimo  ') as id`, [A, c.id, t.id])).id;
  assert.equal((await um(`select comentario from crm_nps where id = $1`, [id1])).comentario, "ótimo");

  const id2 = (await um(`select crm_registrar_nps($1, $2, $3, 4) as id`, [A, c.id, t.id])).id;
  assert.equal(id2, id1, "a mesma resposta, corrigida");
  const n = await um(`select nota, comentario from crm_nps where contato_id = $1`, [c.id]);
  assert.equal(n.nota, 4);
  assert.equal(n.comentario, null);

  await assert.rejects(um(`select crm_registrar_nps($1, $2, $3, 11)`, [A, c.id, t.id]), /de 0 a 10/);
  await assert.rejects(um(`select crm_registrar_nps($1, $2, $3, -1)`, [A, c.id, t.id]), /de 0 a 10/);

  // quem desistiu não responde
  const m = (await um(`select id from crm_matriculas where contato_id = $1`, [c.id])).id;
  await um(`select crm_mudar_matricula($1, $2, 'desistente')`, [A, m]);
  await assert.rejects(um(`select crm_registrar_nps($1, $2, $3, 8)`, [A, c.id, t.id]), /não está matriculado/);
});

test("concluir turma: os ativos viram ex-alunos, quem desistiu fica como estava, e a turma não conclui duas vezes", async () => {
  const p = await produto();
  const t = await turma(p.id);
  const ativo = await contato();
  const desistiu = await contato();
  await um(`select crm_matricular($1, $2, $3)`, [A, ativo.id, t.id]);
  const m2 = (await um(`select crm_matricular($1, $2, $3) as id`, [A, desistiu.id, t.id])).id;
  await um(`select crm_mudar_matricula($1, $2, 'desistente')`, [A, m2]);

  const n = (await um(`select crm_concluir_turma($1, $2, 'Bia') as n`, [A, t.id])).n;
  assert.equal(n, 1);
  assert.equal((await um(`select status from crm_turmas where id = $1`, [t.id])).status, "concluida");
  assert.equal((await papeis(ativo)).ex_aluno, true);
  assert.equal((await papeis(ativo)).aluno, false);
  assert.equal((await um(`select status from crm_matriculas where id = $1`, [m2])).status, "desistente");

  await assert.rejects(um(`select crm_concluir_turma($1, $2)`, [A, t.id]), /não existe ou já terminou/);
  await assert.rejects(um(`select crm_concluir_turma($1, $2)`, [B, (await turma(p.id)).id]), /não existe ou já terminou/);
});

test("resumo da turma: alunos por estado e NPS no sentido de verdade", async () => {
  const t = await turma((await produto()).id);
  const notas = [10, 9, 8, 6, 2];
  for (const nota of notas) {
    const c = await contato();
    await um(`select crm_matricular($1, $2, $3)`, [A, c.id, t.id]);
    await um(`select crm_registrar_nps($1, $2, $3, $4)`, [A, c.id, t.id, nota]);
  }
  const extra = await contato();
  const m = (await um(`select crm_matricular($1, $2, $3) as id`, [A, extra.id, t.id])).id;
  await um(`select crm_mudar_matricula($1, $2, 'cancelada')`, [A, m]);

  const r = await um(`select * from crm_turma_resumo where turma_id = $1`, [t.id]);
  assert.equal(Number(r.ativas), 5);
  assert.equal(Number(r.saidas), 1);
  assert.equal(Number(r.concluidas), 0);
  assert.equal(Number(r.respostas_nps), 5);
  assert.equal(r.nota_media, "7.0");
  // 2 promotores (10, 9), 2 detratores (6, 2), 5 respostas: (2 - 2) / 5 = 0
  assert.equal(Number(r.nps), 0);

  const vazia = await um(`select * from crm_turma_resumo where turma_id = $1`, [(await turma((await produto()).id)).id]);
  assert.equal(Number(vazia.ativas), 0);
  assert.equal(vazia.nps, null, "sem resposta não há NPS, e não zero");
});

test("SAIR pelo telefone antigo de uma ficha juntada tira a pessoa toda dos disparos", async () => {
  const origem = await contato();
  const destino = await contato();
  await q(`select crm_mesclar_contatos($1, $2, $3, 'Ana')`, [A, origem.id, destino.id]);
  assert.equal((await um(`select opt_out from contatos where id = $1`, [destino.id])).opt_out, false);

  // o webhook acha a ficha pelo telefone antigo e liga o opt_out nela
  await q(`update contatos set opt_out = true where id = $1`, [origem.id]);

  assert.equal((await um(`select opt_out from contatos where id = $1`, [destino.id])).opt_out, true, "a ficha viva saiu junto");
  assert.equal(await tem(destino, "marketing_whatsapp"), false, "e a revogação ficou registrada nela");
  const h = await um(`select fonte from crm_consentimentos where contato_id = $1 and finalidade = 'marketing_whatsapp' order by registrado_em desc, seq desc limit 1`, [destino.id]);
  assert.equal(h.fonte, "opt_out");

  // o caminho contrário não sobe sozinho: voltar a receber é decisão sobre a ficha que vale
  await q(`update contatos set opt_out = false where id = $1`, [origem.id]);
  assert.equal((await um(`select opt_out from contatos where id = $1`, [destino.id])).opt_out, true);
});

test("opt_out de ficha comum não mexe em outra ficha", async () => {
  const a = await contato();
  const b = await contato();
  await q(`update contatos set opt_out = true where id = $1`, [a.id]);
  assert.equal((await um(`select opt_out from contatos where id = $1`, [b.id])).opt_out, false);
});

// ---------------------------------------------------------------------------
// Fase 4: os fatos que os gatilhos de ciclo de vida enxergam (crm_evento_*)

const matricular = async (c, t) =>
  (await um(`select crm_matricular($1, $2, $3) as id`, [A, c.id, t.id])).id;

test("gatilhos de ciclo de vida: a restrição aceita os quatro e ainda recusa o que não existe", async () => {
  for (const g of ["curso_concluido", "nps_registrado", "aluno_parado", "contrato_vencendo", "venda_ganha"]) {
    await q(`insert into crm_automacoes (cliente_id, nome, gatilho) values ($1, $2, $3)`, [A, `auto ${g}`, g]);
  }
  await assert.rejects(
    () => q(`insert into crm_automacoes (cliente_id, nome, gatilho) values ($1, 'x', 'inventado')`, [A]),
    /crm_automacoes_gatilho_check/,
  );
});

test("curso_concluido: só matrícula concluída, na ficha que vale, e nunca de ficha anonimizada", async () => {
  const t = await turma((await produto()).id);
  const [c1, c2, c3, c4] = [await contato(), await contato(), await contato(), await contato()];
  const m1 = await matricular(c1, t);
  const m2 = await matricular(c2, t);
  await matricular(c3, t); // continua ativa
  await um(`select crm_mudar_matricula($1, $2, 'concluida')`, [A, m1]);
  await um(`select crm_mudar_matricula($1, $2, 'concluida')`, [A, m2]);

  const ids = async () => (await q(`select contato_id from crm_evento_curso_concluido where turma_id = $1`, [t.id]))
    .map((r) => r.contato_id).sort();
  assert.deepEqual(await ids(), [c1.id, c2.id].sort(), "quem ainda cursa não entra");

  const fato = await um(`select * from crm_evento_curso_concluido where matricula_id = $1`, [m1]);
  assert.equal(fato.cliente_id, A);
  assert.equal(fato.produto_id, t.produto_id);
  assert.ok(fato.concluida_em, "o instante da conclusão é a marca do fato");

  // c2 foi juntada a c4: o fato aparece na ficha que vale
  await q(`select crm_mesclar_contatos($1, $2, $3, 'Ana')`, [A, c2.id, c4.id]);
  assert.deepEqual(await ids(), [c1.id, c4.id].sort());

  // LGPD: ficha anonimizada some da visão
  await q(`select crm_anonimizar_contato($1, $2, 'Ana')`, [A, c1.id]);
  assert.deepEqual(await ids(), [c4.id]);
});

test("nps_registrado: a nota vem na ficha que vale, e corrigir a nota renova o fato", async () => {
  const t = await turma((await produto()).id);
  const c = await contato();
  await matricular(c, t);
  await um(`select crm_registrar_nps($1, $2, $3, 9)`, [A, c.id, t.id]);

  const v1 = await um(`select * from crm_evento_nps where contato_id = $1`, [c.id]);
  assert.equal(Number(v1.nota), 9);
  assert.equal(v1.turma_id, t.id);

  await um(`select crm_registrar_nps($1, $2, $3, 4)`, [A, c.id, t.id]);
  const todas = await q(`select nota, respondido_em from crm_evento_nps where contato_id = $1`, [c.id]);
  assert.equal(todas.length, 1, "a correção não duplica o fato");
  assert.equal(Number(todas[0].nota), 4);
  assert.ok(todas[0].respondido_em >= v1.respondido_em, "e a marca do fato avança, então a automação dispara de novo");

  await q(`select crm_anonimizar_contato($1, $2, 'Ana')`, [A, c.id]);
  assert.equal((await q(`select 1 from crm_evento_nps where nps_id = $1`, [v1.nps_id])).length, 0);
});

test("aluno_parado: conta desde a última atividade, só em turma em andamento e matrícula ativa", async () => {
  const prod = await produto();
  const t = await turma(prod.id, "em_andamento");
  const c = await contato();
  const m = await matricular(c, t);
  const dias = async () => (await um(`select dias_parado from crm_evento_aluno_parado where matricula_id = $1`, [m]))?.dias_parado;

  // sem nenhum registro: vale a data da matrícula
  await q(`update crm_matriculas set criado_em = now() - interval '20 days' where id = $1`, [m]);
  assert.equal(await dias(), 20);

  // presença recente zera a conta; falta não é atividade
  const aula1 = (await um(`insert into crm_aulas (cliente_id, turma_id, titulo) values ($1, $2, 'A1') returning id`, [A, t.id])).id;
  const aula2 = (await um(`insert into crm_aulas (cliente_id, turma_id, titulo) values ($1, $2, 'A2') returning id`, [A, t.id])).id;
  await q(`insert into crm_presencas (cliente_id, aula_id, matricula_id, presente, registrado_em)
           values ($1, $2, $3, true, now() - interval '3 days')`, [A, aula1, m]);
  await q(`insert into crm_presencas (cliente_id, aula_id, matricula_id, presente) values ($1, $2, $3, false)`, [A, aula2, m]);
  assert.equal(await dias(), 3, "a falta de hoje não conta como atividade");

  // progresso mais recente que a presença
  await q(`insert into crm_progresso (cliente_id, matricula_id, percentual, atualizado_em)
           values ($1, $2, 50, now() - interval '1 day')`, [A, m]);
  assert.equal(await dias(), 1);

  // matrícula que deixou de estar ativa sai
  await um(`select crm_mudar_matricula($1, $2, 'desistente')`, [A, m]);
  assert.equal(await dias(), undefined);
});

test("aluno_parado: turma que ainda não começou não tem aluno parado, e o início da turma conta", async () => {
  const prod = await produto();
  const planejada = await turma(prod.id, "planejada");
  const c1 = await contato();
  const m1 = await matricular(c1, planejada);
  await q(`update crm_matriculas set criado_em = now() - interval '40 days' where id = $1`, [m1]);
  assert.equal((await q(`select 1 from crm_evento_aluno_parado where matricula_id = $1`, [m1])).length, 0,
    "turma planejada: ninguém está parado");

  // matriculado há 40 dias, mas a turma começou há 2: parado há 2, não há 40
  const t = await turma(prod.id, "em_andamento");
  await q(`update crm_turmas set inicio = current_date - 2 where id = $1`, [t.id]);
  const c2 = await contato();
  const m2 = await matricular(c2, t);
  await q(`update crm_matriculas set criado_em = now() - interval '40 days' where id = $1`, [m2]);
  assert.equal((await um(`select dias_parado from crm_evento_aluno_parado where matricula_id = $1`, [m2])).dias_parado, 2);

  // turma concluída: sai
  await q(`update crm_turmas set status = 'concluida' where id = $1`, [t.id]);
  assert.equal((await q(`select 1 from crm_evento_aluno_parado where matricula_id = $1`, [m2])).length, 0);
});

test("contrato_vencendo: só contrato ativo com fim, para o titular ou para o decisor vigente da empresa", async () => {
  const prod = await produto("servico");
  const titular = await contato();
  const contrato = async (extra) => (await um(
    `insert into crm_contratos (cliente_id, contato_id, empresa_id, produto_id, inicio, fim, status)
     values ($1, $2, $3, $4, current_date - 100, current_date + $5::int, $6) returning id`,
    [A, extra.contato ?? null, extra.empresa ?? null, prod.id, extra.dias, extra.status ?? "ativo"],
  )).id;
  const visto = (id) => um(`select * from crm_evento_contrato_vencendo where contrato_id = $1`, [id]);

  const k1 = await contrato({ contato: titular.id, dias: 10 });
  const f1 = await visto(k1);
  assert.equal(f1.dias_para_fim, 10);
  assert.equal(f1.contato_id, titular.id);
  assert.equal(f1.produto_id, prod.id);

  assert.equal(await visto(await contrato({ contato: titular.id, dias: 10, status: "encerrado" })), undefined);
  assert.equal(await visto(await contrato({ contato: titular.id, dias: 10, status: "proposta" })), undefined);
  const semFim = (await um(
    `insert into crm_contratos (cliente_id, contato_id, produto_id, inicio, status) values ($1, $2, $3, current_date, 'ativo') returning id`,
    [A, titular.id, prod.id])).id;
  assert.equal(await visto(semFim), undefined, "sem data de fim não há o que vencer");

  // contrato de empresa: o decisor VIGENTE recebe, e uma linha só por contrato
  const empresa = (await um(`insert into crm_empresas (cliente_id, razao_social) values ($1, 'Acme Ltda') returning id`, [A])).id;
  const [operacional, decisor, exDecisor] = [await contato(), await contato(), await contato()];
  await q(`insert into crm_contato_empresa (cliente_id, contato_id, empresa_id, papel) values
            ($1, $2, $4, 'operacional'), ($1, $3, $4, 'decisor')`, [A, operacional.id, decisor.id, empresa]);
  await q(`insert into crm_contato_empresa (cliente_id, contato_id, empresa_id, papel, ate)
           values ($1, $2, $3, 'decisor', current_date - 30)`, [A, exDecisor.id, empresa]);
  const k2 = await contrato({ empresa, dias: 5 });
  const linhas = await q(`select contato_id from crm_evento_contrato_vencendo where contrato_id = $1`, [k2]);
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].contato_id, decisor.id);

  // contrato vencido há dias e ainda "ativo": a visão traz o número negativo, a varredura decide o corte
  const k3 = await contrato({ contato: titular.id, dias: -3 });
  assert.equal((await visto(k3)).dias_para_fim, -3);
});

// ---------------------------------------------------------------------------
// Linha do tempo do contato (seção 13)

const tempo = (c, extra = {}, cliente = A) => q(
  `select * from contato_linha_do_tempo($1, $2, $3, $4, $5)`,
  [cliente, c.id, extra.antes ?? null, extra.limite ?? 50, extra.tipos ?? null],
);

test("linha do tempo: junta o que aconteceu com a pessoa, do mais novo para o mais antigo", async () => {
  const c = await contato();
  const p = await produto();
  const t = await turma(p.id);
  const neg = await negocioDe(c, "Mentoria");
  await q(`insert into crm_notas (cliente_id, contato_id, texto, autor) values ($1, $2, 'ligou de volta', 'Rita')`, [A, c.id]);
  await q(`insert into crm_historico (cliente_id, negocio_id, tipo, detalhe, quem) values ($1, $2, 'etapa', '{"para":"Proposta"}', 'Rita')`, [A, neg.id]);
  await q(`insert into crm_historico (cliente_id, negocio_id, tipo, quem) values ($1, $2, 'tarefa', 'Rita')`, [A, neg.id]);
  await q(`insert into crm_tarefas (cliente_id, contato_id, titulo, criado_por, concluida_em, concluida_por)
           values ($1, $2, 'Mandar proposta', 'Rita', now(), 'Rita')`, [A, c.id]);
  await consentir(c, "marketing_whatsapp", true, "formulario");
  await venda({ contato: c.id, produto: p.id, valor: 300, id: "TX-T1", turma: t.id });
  await q(`select crm_registrar_nps($1, $2, $3, 9, 'ótimo')`, [A, c.id, t.id]);

  const linhas = await tempo(c);
  const tipos = linhas.map((l) => l.tipo);
  for (const esperado of ["nota", "negocio", "consentimento", "pedido", "pagamento", "matricula", "nps", "tarefa", "tarefa_concluida", "papel"]) {
    assert.ok(tipos.includes(esperado), `faltou ${esperado}: ${tipos.join(",")}`);
  }
  // a tarefa do histórico do negócio não aparece duas vezes
  assert.equal(linhas.filter((l) => l.tipo === "negocio").length, 1);
  assert.equal(linhas.find((l) => l.tipo === "negocio").detalhe.negocio, "Mentoria");
  assert.equal(linhas.find((l) => l.tipo === "nota").autor, "Rita");
  assert.equal(linhas.find((l) => l.tipo === "pagamento").detalhe.valor, 300);
  assert.equal(linhas.find((l) => l.tipo === "nps").detalhe.nota, 9);
  assert.equal(linhas.find((l) => l.tipo === "consentimento").titulo, "marketing_whatsapp");

  // do mais novo para o mais antigo
  const instantes = linhas.map((l) => new Date(l.quando).getTime());
  assert.deepEqual(instantes, [...instantes].sort((a, b) => b - a));
});

test("linha do tempo: paginação por instante, filtro de tipo e limite com teto", async () => {
  const c = await contato();
  for (let i = 0; i < 5; i++) {
    await q(`insert into crm_notas (cliente_id, contato_id, texto, criado_em) values ($1, $2, $3, now() - ($4 || ' hours')::interval)`,
      [A, c.id, `nota ${i}`, String(i + 1)]);
  }
  // A paginação é inclusiva: a página seguinte recomeça NO instante onde a
  // anterior parou, e quem chama descarta o que já mostrou.
  const pagina1 = await tempo(c, { tipos: ["nota"], limite: 2 });
  assert.deepEqual(pagina1.map((l) => l.detalhe.texto), ["nota 0", "nota 1"]);
  // a segunda começa NA nota 1 (já mostrada) e traz a 2
  const pagina2 = await tempo(c, { tipos: ["nota"], limite: 2, antes: pagina1[1].quando });
  assert.deepEqual(pagina2.map((l) => l.detalhe.texto), ["nota 1", "nota 2"]);
  const pagina3 = await tempo(c, { tipos: ["nota"], limite: 2, antes: pagina2[1].quando });
  assert.deepEqual(pagina3.map((l) => l.detalhe.texto), ["nota 2", "nota 3"]);
  const ultima = await tempo(c, { tipos: ["nota"], limite: 2, antes: pagina3[1].quando });
  assert.deepEqual(ultima.map((l) => l.detalhe.texto), ["nota 3", "nota 4"]);
  assert.deepEqual((await tempo(c, { tipos: ["nota"], limite: 2, antes: ultima[1].quando })).map((l) => l.detalhe.texto), ["nota 4"],
    "no fim, só sobra o que já se tinha mostrado");

  assert.equal((await tempo(c, { tipos: ["pedido"] })).length, 0, "filtro de tipo");
  assert.equal((await tempo(c, { limite: 0 })).length, 1, "limite mínimo é 1");
  assert.equal((await tempo(c, { limite: -5 })).length, 1);
  // 5 notas + o papel "lead" que nasce junto com o contato
  assert.equal((await tempo(c, { limite: 100000 })).length, 6, "teto de 200 não corta o que cabe");
});

test("linha do tempo: ficha mesclada mostra o histórico das duas, de qualquer uma das duas portas", async () => {
  const origem = await contato();
  const destino = await contato();
  await q(`insert into crm_notas (cliente_id, contato_id, texto) values ($1, $2, 'da origem')`, [A, origem.id]);
  await q(`insert into crm_notas (cliente_id, contato_id, texto) values ($1, $2, 'do destino')`, [A, destino.id]);
  await q(`select crm_mesclar_contatos($1, $2, $3, 'Ana')`, [A, origem.id, destino.id]);

  for (const porta of [origem, destino]) {
    const notas = (await tempo(porta, { tipos: ["nota"] })).map((l) => l.detalhe.texto).sort();
    assert.deepEqual(notas, ["da origem", "do destino"]);
  }
});

test("linha do tempo: não vaza entre empresas nem para contato que não é da empresa", async () => {
  const c = await contato();
  await q(`insert into crm_notas (cliente_id, contato_id, texto) values ($1, $2, 'segredo da Ousadia')`, [A, c.id]);
  assert.equal((await tempo(c, {}, B)).length, 0, "empresa errada não enxerga");
  const alheio = await contato({}, B);
  assert.equal((await tempo(alheio, {}, A)).length, 0, "contato de outra empresa não abre");
  assert.equal((await q(`select * from contato_linha_do_tempo($1, gen_random_uuid())`, [A])).length, 0, "contato que não existe");
});

test("linha do tempo: ficha anonimizada mostra a estrutura, nunca o texto", async () => {
  const c = await contato();
  await q(`insert into crm_notas (cliente_id, contato_id, texto) values ($1, $2, 'CPF 123.456.789-00')`, [A, c.id]);
  await q(`insert into crm_tarefas (cliente_id, contato_id, titulo) values ($1, $2, 'ligar para a Maria')`, [A, c.id]);
  await consentir(c, "marketing_email", true);
  await q(`select crm_anonimizar_contato($1, $2, 'Ana')`, [A, c.id]);

  const linhas = await tempo(c);
  assert.ok(linhas.length >= 3);
  const bruto = JSON.stringify(linhas);
  assert.ok(!bruto.includes("123.456") && !bruto.includes("Maria"), bruto);
  assert.equal(linhas.find((l) => l.tipo === "nota").detalhe.texto, "[anonimizado]");
});

test("linha do tempo: indicação e disparo entram, e a pessoa do outro lado aparece pelo nome", async () => {
  const indicador = await contato({ nome: "Bia Mãe" });
  const indicado = await contato({ nome: "Caio Filho" });
  await q(`insert into crm_indicacoes (cliente_id, indicador_id, indicado_id) values ($1, $2, $3)`, [A, indicador.id, indicado.id]);

  const doIndicador = (await tempo(indicador, { tipos: ["indicacao"] }))[0];
  assert.equal(doIndicador.titulo, "Indicou");
  assert.equal(doIndicador.detalhe.outra_pessoa, "Caio Filho");
  const doIndicado = (await tempo(indicado, { tipos: ["indicacao"] }))[0];
  assert.equal(doIndicado.titulo, "Foi indicada");
  assert.equal(doIndicado.detalhe.outra_pessoa, "Bia Mãe");

  const d = (await um(`insert into disparos (cliente_id, nome, texto) values ($1, 'Black Friday', 'oi') returning id`, [A])).id;
  await q(`insert into disparo_envios (disparo_id, contato_id, telefone, estado, enviado_em) values ($1, $2, $3, 'enviado', now())`,
    [d, indicador.id, indicador.telefone_e164]);
  await q(`insert into disparo_envios (disparo_id, contato_id, telefone, estado) values ($1, $2, $3, 'pendente')`,
    [d, indicado.id, indicado.telefone_e164]);
  assert.equal((await tempo(indicador, { tipos: ["disparo"] }))[0].titulo, "Black Friday");
  assert.equal((await tempo(indicado, { tipos: ["disparo"] })).length, 0, "envio que ainda não saiu não é fato");
});

test("linha do tempo: um corte de página no meio de eventos do mesmo instante não perde nenhum", async () => {
  // Uma venda grava pedido, pagamento e matrícula na mesma transação: mesmo instante.
  const c = await contato();
  const p = await produto();
  const t = await turma(p.id);
  await venda({ contato: c.id, produto: p.id, valor: 500, id: "TX-EMPATE", turma: t.id });
  const todos = await tempo(c, { limite: 200 });
  const instantes = todos.map((l) => new Date(l.quando).getTime());
  assert.ok(new Set(instantes).size < instantes.length, "a venda mesmo deixou eventos empatados");

  // O maior grupo de eventos no mesmo instante. A página inclusiva nunca perde ninguém desde
  // que o grupo seja MENOR que a página (com página igual ao grupo, a seguinte traria só o grupo
  // de novo); por isso a API não pede menos de 20.
  const porInstante = new Map();
  for (const i of instantes) porInstante.set(i, (porInstante.get(i) || 0) + 1);
  const grupo = Math.max(...porInstante.values());
  assert.ok(grupo >= 3, `pedido, pagamento e matrícula juntos: grupo de ${grupo}`);

  for (const limite of [grupo + 1, grupo + 3]) {
    const mostrados = new Set();
    let antes = null;
    for (let voltas = 0; voltas < 50; voltas++) {
      const pagina = await tempo(c, { limite, antes });
      const novos = pagina.filter((l) => !mostrados.has(`${l.tipo}:${l.ref_id}`));
      if (!novos.length) break;
      novos.forEach((l) => mostrados.add(`${l.tipo}:${l.ref_id}`));
      antes = pagina[pagina.length - 1].quando;
    }
    assert.equal(mostrados.size, todos.length, `limite ${limite}: nada se perde`);
  }
});
