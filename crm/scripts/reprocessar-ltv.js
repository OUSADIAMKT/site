// Refaz no LTV as vendas da HeroSpark que falharam nele.
//
// Quando a venda é processada o funil anda primeiro; se o registro do pedido,
// do pagamento ou da matrícula tropeça (banco sem a migração 05, contato sem
// ficha...), o evento fica "processado" com erro "LTV: <motivo>". Este script
// tenta de novo SÓ essa parte; o funil não se mexe.
//
//   node --env-file=/etc/ousadia-crm.env scripts/reprocessar-ltv.js             (mostra)
//   node --env-file=/etc/ousadia-crm.env scripts/reprocessar-ltv.js --confirmar (refaz)
//
// Pode rodar quantas vezes quiser: pedido e estorno são idempotentes.

import { db } from "../api/_db.js";
import { refazerLtv } from "../api/_ltv.js";

const confirmar = process.argv.includes("--confirmar");
const itens = await refazerLtv(db(), { confirmar });

for (const i of itens) {
  const fim = !confirmar ? "" : i.ok ? `  ->  ok${i.pedido_id ? ` (pedido ${i.pedido_id})` : " (venda nunca entrou no LTV)"}` : `  ->  falhou: ${i.erro}`;
  console.log(`${i.id}  ${i.status}  (${i.erro_anterior})${fim}`);
}
console.log(confirmar
  ? `\n${itens.filter((i) => i.ok).length} de ${itens.length} refeito(s).`
  : `\n${itens.length} evento(s) com falha no LTV. Nada mudou. Rode com --confirmar para refazer.`);
