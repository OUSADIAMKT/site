// GET  /api/painel-turmas?cliente=            as turmas, com os números de cada uma
// GET  /api/painel-turmas?cliente=&turma=ID   quem está na turma
// POST /api/painel-turmas?cliente=            { acao: "salvar" | "concluir", ... }
//
// Operador e gestor: turma, matrícula e NPS são a base de alunos da empresa
// inteira, como contatos (api/_crm.js). Atendente comum não entra.

import { db } from "./_db.js";
import { barrouGestor, clientePermitido, sessao } from "./_painel.js";
import { listarTurmas, alunosDaTurma, salvarTurma, concluirTurma } from "./_turmas.js";

export default async function handler(req, res) {
  if (await barrouGestor(req, res)) return;

  const q = req.query || {};
  const corpo = req.body || {};
  const clienteId = await clientePermitido(req, q.cliente || corpo.cliente);
  if (!clienteId) return res.status(403).json({ error: "Cliente não permitido." });

  const sb = db();
  try {
    if (req.method === "GET") {
      if (q.turma) {
        const t = await alunosDaTurma(sb, clienteId, q.turma);
        if (!t) return res.status(404).json({ error: "Turma não encontrada." });
        return res.status(200).json(t);
      }
      return res.status(200).json(await listarTurmas(sb, clienteId));
    }

    if (req.method === "POST") {
      const s = await sessao(req);
      const quem = s?.nome || "Operador";
      if (corpo.acao === "concluir") return res.status(200).json(await concluirTurma(sb, clienteId, corpo.id, quem));
      if (corpo.acao === "salvar") return res.status(200).json({ turma: await salvarTurma(sb, clienteId, corpo.dados || {}) });
      return res.status(400).json({ error: "Ação desconhecida." });
    }

    return res.status(405).json({ error: "Método não permitido" });
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
}
