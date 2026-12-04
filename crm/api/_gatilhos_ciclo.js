// Os gatilhos de ciclo de vida do aluno e do cliente (Fase 4): curso concluído,
// NPS respondido, aluno parado e contrato perto do fim.
//
// Todos são "de relógio": a fila do servidor chama `varrerCiclo` junto com os
// outros gatilhos, a cada 5 minutos. Cada fato vem de uma visão do banco
// (`crm_evento_*`, em banco/05-ltv.sql), que já entrega a ficha que vale
// (mesclada segue o ponteiro, anonimizada nunca aparece) e leva uma `marca`
// do FATO, não do relógio. Varrer a mesma janela de novo recusa a repetição
// pelo índice único de `crm_automacao_execucoes`.
//
// Curso concluído e NPS olham só os últimos 7 dias: o fato mais velho que isso
// já passou, e disparar agora, ao ligar uma automação, seria spam retroativo.
// Aluno parado e contrato perto do fim olham o estado de HOJE, porque o fato é
// justamente "ainda está assim".
//
// Nenhum deles manda mensagem. Eles criam tarefa, anotação e etiqueta na ficha.

import { dispararGatilho } from "./_comercial.js";

const DIA = 86_400_000;
const LIMITE = 500;

/** O número da condição, ou o padrão quando a automação não disse. */
function dias(valor, padrao) {
  if (valor === undefined || valor === null || valor === "") return padrao;
  const n = Number(valor);
  return Number.isFinite(n) ? n : padrao;
}

/** Erro do banco vira exceção: visão que não existe não pode parecer "ninguém a avisar". */
function linhas({ data, error }, visao) {
  if (error) throw new Error(`${visao}: ${error.message}`);
  return data || [];
}

/**
 * @param automacoesDo  (sb, clienteId, gatilho) => automações ativas do gatilho,
 *                      a mesma função que o relógio usa para pular o que ninguém ligou.
 */
export async function varrerCiclo(sb, clienteId, agora, automacoesDo) {
  const feitos = { curso_concluido: 0, nps_registrado: 0, aluno_parado: 0, contrato_vencendo: 0 };
  const desde = new Date(agora - 7 * DIA).toISOString();

  if ((await automacoesDo(sb, clienteId, "curso_concluido")).length) {
    const lista = linhas(await sb.from("crm_evento_curso_concluido")
      .select("matricula_id, contato_id, responsavel_id, score, turma_id, produto_id, concluida_em")
      .eq("cliente_id", clienteId).gte("concluida_em", desde).limit(LIMITE), "crm_evento_curso_concluido");
    for (const r of lista) {
      await dispararGatilho(sb, clienteId, "curso_concluido", {
        alvo_id: r.matricula_id, matricula_id: r.matricula_id, contato_id: r.contato_id,
        responsavel_id: r.responsavel_id || null, score: r.score || 0,
        turma_id: r.turma_id, produto_id: r.produto_id, marca: r.concluida_em,
      });
      feitos.curso_concluido += 1;
    }
  }

  if ((await automacoesDo(sb, clienteId, "nps_registrado")).length) {
    const lista = linhas(await sb.from("crm_evento_nps")
      .select("nps_id, contato_id, responsavel_id, score, turma_id, contrato_id, nota, respondido_em")
      .eq("cliente_id", clienteId).gte("respondido_em", desde).limit(LIMITE), "crm_evento_nps");
    for (const r of lista) {
      await dispararGatilho(sb, clienteId, "nps_registrado", {
        alvo_id: r.nps_id, contato_id: r.contato_id, responsavel_id: r.responsavel_id || null,
        score: r.score || 0, turma_id: r.turma_id || null, contrato_id: r.contrato_id || null,
        nota: Number(r.nota), marca: r.respondido_em,
      });
      feitos.nps_registrado += 1;
    }
  }

  // Aluno parado: N dias por automação (14, se vazio). A varredura traz quem
  // passou do MENOR N; cada automação confere o seu na condição.
  const paradas = await automacoesDo(sb, clienteId, "aluno_parado");
  if (paradas.length) {
    const minimo = Math.min(...paradas.map((a) => dias(a.condicoes?.dias_parado, 14)));
    const lista = linhas(await sb.from("crm_evento_aluno_parado")
      .select("matricula_id, contato_id, responsavel_id, score, turma_id, produto_id, ultima_atividade, dias_parado")
      .eq("cliente_id", clienteId).gte("dias_parado", minimo).limit(LIMITE), "crm_evento_aluno_parado");
    for (const r of lista) {
      await dispararGatilho(sb, clienteId, "aluno_parado", {
        alvo_id: r.matricula_id, matricula_id: r.matricula_id, contato_id: r.contato_id,
        responsavel_id: r.responsavel_id || null, score: r.score || 0,
        turma_id: r.turma_id, produto_id: r.produto_id, dias_parado: r.dias_parado,
        // A marca é a última atividade: voltou a aparecer e parou de novo,
        // é um fato novo.
        marca: r.ultima_atividade,
      });
      feitos.aluno_parado += 1;
    }
  }

  // Contrato perto do fim: faltam até N dias por automação (30, se vazio).
  const vencendo = await automacoesDo(sb, clienteId, "contrato_vencendo");
  if (vencendo.length) {
    const maximo = Math.max(...vencendo.map((a) => dias(a.condicoes?.dias_para_fim, 30)));
    const lista = linhas(await sb.from("crm_evento_contrato_vencendo")
      .select("contrato_id, contato_id, responsavel_id, score, produto_id, fim, dias_para_fim")
      .eq("cliente_id", clienteId).gte("dias_para_fim", 0).lte("dias_para_fim", maximo).limit(LIMITE), "crm_evento_contrato_vencendo");
    for (const r of lista) {
      await dispararGatilho(sb, clienteId, "contrato_vencendo", {
        alvo_id: r.contrato_id, contrato_id: r.contrato_id, contato_id: r.contato_id,
        responsavel_id: r.responsavel_id || null, score: r.score || 0,
        produto_id: r.produto_id, dias_para_fim: r.dias_para_fim,
        // A marca é a data de fim: renovou e ganhou outra data, é um fato novo.
        marca: r.fim,
      });
      feitos.contrato_vencendo += 1;
    }
  }

  return feitos;
}
