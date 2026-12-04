-- Desfaz o 05-ltv.sql. NÃO faz parte da instalação: só para voltar atrás.
--
-- ATENÇÃO: apaga as tabelas novas e TUDO o que estiver nelas (pedidos,
-- matrículas, consentimentos, auditoria...). Se já houver dado de verdade,
-- tire um backup antes (pg_dump). As colunas novas de `contatos` e
-- `crm_produtos` também saem.
--
-- Rodar como superusuário, numa transação:
--   psql -v ON_ERROR_STOP=1 --single-transaction -d crm -f banco/05-ltv-reversao.sql
--
-- Depois do 05 de novo: rode o 05 e em seguida o 03-permissoes.sql.

set search_path = public, extensions;

-- gatilhos em tabelas que o 05 NÃO criou
drop trigger if exists crm_contato_lead on public.contatos;
drop trigger if exists crm_opt_out_novo on public.contatos;
drop trigger if exists crm_opt_out_mudou on public.contatos;

-- Linha do tempo do contato (seção 13)
drop function if exists public.contato_linha_do_tempo(uuid, uuid, timestamptz, integer, text[]);

-- Fase 4: os quatro gatilhos novos deixam de existir. Automação que usa um
-- deles seria recusada pela restrição antiga, então é apagada (junto com o que
-- ela executou, por cascata).
drop view if exists public.crm_evento_contrato_vencendo;
drop view if exists public.crm_evento_aluno_parado;
drop view if exists public.crm_evento_nps;
drop view if exists public.crm_evento_curso_concluido;
delete from public.crm_automacoes
 where gatilho in ('curso_concluido', 'nps_registrado', 'aluno_parado', 'contrato_vencendo');
alter table public.crm_automacoes drop constraint if exists crm_automacoes_gatilho_check;
alter table public.crm_automacoes add constraint crm_automacoes_gatilho_check
  check (gatilho = any (array[
    'contato_novo', 'negocio_novo', 'etapa_mudou', 'etiqueta_mudou', 'responsavel_mudou',
    'sem_interacao', 'tarefa_vencida', 'venda_ganha', 'venda_perdida', 'score_atingido']));

-- visões
drop view if exists public.crm_turma_resumo;
drop view if exists public.crm_gate_nps_turma;
drop view if exists public.crm_gate_perfil_vivo;
drop view if exists public.crm_contato_ltv;
drop view if exists public.crm_contato_papeis;
drop view if exists public.crm_consentimento_atual;

-- tabelas, das que dependem para as que são dependidas
drop table if exists public.crm_mensagens_sugeridas;
drop table if exists public.crm_memoria_ia;
drop table if exists public.crm_comissoes;
drop table if exists public.crm_indicacoes;
drop table if exists public.crm_proximas_ofertas;
drop table if exists public.crm_scores;
drop table if exists public.crm_depoimentos;
drop table if exists public.crm_resultados;
drop table if exists public.crm_nps;
drop table if exists public.crm_progresso;
drop table if exists public.crm_presencas;
drop table if exists public.crm_aulas;
drop table if exists public.crm_matriculas;
drop table if exists public.crm_pagamentos;
drop table if exists public.crm_pedido_itens;
drop table if exists public.crm_pedidos;
drop table if exists public.crm_contratos;
drop table if exists public.crm_turmas;
drop table if exists public.crm_contato_empresa;
drop table if exists public.crm_empresas;
drop table if exists public.crm_jornada;
drop table if exists public.crm_consentimentos;
drop table if exists public.crm_segmentos;
drop table if exists public.crm_auditoria;

-- funções
drop function if exists public.crm_anonimizar_contato(uuid, uuid, text);
drop function if exists public.crm_mesclar_contatos(uuid, uuid, uuid, text);
drop function if exists public.crm_concluir_turma(uuid, uuid, text);
drop function if exists public.crm_registrar_nps(uuid, uuid, uuid, integer, text);
drop function if exists public.crm_mudar_matricula(uuid, uuid, text, text);
drop function if exists public.crm_matricular(uuid, uuid, uuid, text);
drop function if exists public.crm_registrar_consentimento(uuid, uuid, text, boolean, text, text, text, text);
drop function if exists public.crm_registrar_estorno(uuid, text, text, timestamptz, text);
drop function if exists public.crm_registrar_venda(uuid, uuid, numeric, text, text, uuid, timestamptz, uuid, text, numeric, uuid, text);
drop function if exists public.crm_contato_vivo(uuid);
drop function if exists public.crm_tem_consentimento(uuid, text);
drop function if exists public.crm_tg_mensagem_sugerida_envio();
drop function if exists public.crm_tg_memoria_ia_consentimento();
drop function if exists public.crm_tg_indicacao();
drop function if exists public.crm_tg_consentimento_revogado();
drop function if exists public.crm_tg_depoimento_consentimento();
drop function if exists public.crm_tg_matricula_etapa();
drop function if exists public.crm_tg_contrato_etapa();
drop function if exists public.crm_tg_contato_lead();
drop function if exists public.crm_tg_opt_out();
drop function if exists public.crm_tg_consentimento_whatsapp();
drop function if exists public.crm_tg_auditoria();
drop function if exists public.crm_tg_somente_insercao();
drop function if exists public.crm_tg_atualizado_em();

-- colunas e restrições acrescentadas às tabelas que já existiam
alter table public.contatos drop constraint if exists contatos_indicado_check;
alter table public.contatos drop constraint if exists contatos_mesclado_check;
drop index if exists public.contatos_indicado_idx;
drop index if exists public.contatos_mesclado_idx;
alter table public.contatos drop column if exists cidade;
alter table public.contatos drop column if exists uf;
alter table public.contatos drop column if exists dor;
alter table public.contatos drop column if exists objetivo;
alter table public.contatos drop column if exists indicado_por_id;
alter table public.contatos drop column if exists mesclado_em_id;
alter table public.contatos drop column if exists anonimizado_em;

alter table public.crm_produtos drop constraint if exists crm_produtos_tipo_check;
alter table public.crm_produtos drop constraint if exists crm_produtos_id_cliente;
alter table public.crm_produtos drop column if exists tipo;
