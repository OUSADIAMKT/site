-- 05 · LTV, ciclo de vida do cliente e LGPD (versão 2.0)
--
-- Rodar depois do 04-semente-ousadia.sql e ANTES de rodar o 03-permissoes.sql de
-- novo (a tabela nova precisa ganhar as mesmas permissões das outras). Pode rodar
-- de novo: tudo aqui é `if not exists` / `create or replace`.
--
-- O que entra: consentimento por finalidade (com histórico), pedidos e
-- pagamentos (de onde sai o LTV), matrícula em turma, NPS, resultado,
-- depoimento, scores, próxima oferta, indicação e comissão, memória da IA e
-- as regras de LGPD (mesclar, anonimizar).
--
-- Convenções do CRM, respeitadas aqui:
--   - tudo em `public`, com `cliente_id` e RLS ligada sem nenhuma política;
--   - dinheiro em `numeric(12,2)`, em reais, como `crm_negocios.valor`;
--   - ligação com o contato é composta (contato_id, cliente_id), como em
--     `crm_notas`: um registro de uma empresa nunca aponta para contato de outra;
--   - quem agiu vai em coluna de texto (`registrado_por`, `ator`), nunca em
--     sessão do banco. A exceção são as funções chamadas por `rpc`, que recebem
--     `p_ator` e o repassam à auditoria dentro da própria transação;
--   - regra de várias etapas é função SQL (o PostgREST não segura transação
--     aberta entre chamadas).
--
-- Mesclar contatos NUNCA é automático: o CRM aponta duplicados e uma pessoa
-- decide (mãe e filha dividem e-mail). `crm_mesclar_contatos` só roda por ação
-- manual.

set search_path = public, extensions;

-- ---------------------------------------------------------------------------
-- 0. Apoio
-- ---------------------------------------------------------------------------

create or replace function public.crm_tg_atualizado_em() returns trigger
language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

-- Tabelas de prova (consentimento, auditoria) não aceitam UPDATE nem DELETE.
-- Só as funções de mesclar e de anonimizar, que ligam `crm.manutencao` dentro
-- da própria transação, podem mexer. O PostgREST não deixa quem chama definir
-- essa variável.
create or replace function public.crm_tg_somente_insercao() returns trigger
language plpgsql as $$
begin
  if current_setting('crm.manutencao', true) = 'on' then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  raise exception 'Tabela % é somente inserção (histórico)', tg_table_name;
end $$;

-- Auditoria genérica (tabelas com coluna `id uuid` e `cliente_id`).
create table if not exists public.crm_auditoria (
  id bigint generated always as identity primary key,
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  ator text,
  tabela text not null,
  registro_id uuid,
  acao text not null,
  antes jsonb,
  depois jsonb,
  ocorreu_em timestamptz not null default now(),
  constraint crm_auditoria_acao_check
    check (acao in ('insert', 'update', 'delete', 'merge', 'anonimizar'))
);
create index if not exists crm_auditoria_registro
  on public.crm_auditoria (cliente_id, tabela, registro_id, ocorreu_em desc);
alter table public.crm_auditoria enable row level security;
create or replace trigger crm_auditoria_imutavel
  before update or delete on public.crm_auditoria
  for each row execute function public.crm_tg_somente_insercao();

create or replace function public.crm_tg_auditoria() returns trigger
language plpgsql as $$
declare
  ator text := nullif(current_setting('crm.ator', true), '');
  linha jsonb;
begin
  if tg_op = 'DELETE' then
    linha := to_jsonb(old);
    insert into public.crm_auditoria (cliente_id, ator, tabela, registro_id, acao, antes)
    values ((linha ->> 'cliente_id')::uuid, ator, tg_table_name, (linha ->> 'id')::uuid, 'delete', linha);
  elsif tg_op = 'UPDATE' then
    linha := to_jsonb(new);
    insert into public.crm_auditoria (cliente_id, ator, tabela, registro_id, acao, antes, depois)
    values ((linha ->> 'cliente_id')::uuid, ator, tg_table_name, (linha ->> 'id')::uuid, 'update', to_jsonb(old), linha);
  else
    linha := to_jsonb(new);
    insert into public.crm_auditoria (cliente_id, ator, tabela, registro_id, acao, depois)
    values ((linha ->> 'cliente_id')::uuid, ator, tg_table_name, (linha ->> 'id')::uuid, 'insert', linha);
  end if;
  return null;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Contato: o que faltava na ficha
--
-- `telefone_e164` continua obrigatório (é ele que liga contato, conversa e
-- disparo). Lead só com e-mail segue como negócio sem contato.
-- ---------------------------------------------------------------------------

alter table public.contatos add column if not exists cidade text;
alter table public.contatos add column if not exists uf text
  check (uf is null or uf ~ '^[A-Z]{2}$');
alter table public.contatos add column if not exists dor text;
alter table public.contatos add column if not exists objetivo text;
-- Quem indicou. Fica na ficha desde o primeiro dia: a comissão depende disso.
alter table public.contatos add column if not exists indicado_por_id uuid
  references public.contatos(id) on delete set null;
-- Ficha absorvida por outra (mescla manual). Quem lê por telefone precisa
-- seguir esse ponteiro: `crm_contato_vivo()`.
alter table public.contatos add column if not exists mesclado_em_id uuid
  references public.contatos(id) on delete set null;
-- LGPD: pedido de exclusão vira anonimização (os números financeiros ficam).
alter table public.contatos add column if not exists anonimizado_em timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'contatos_indicado_check') then
    alter table public.contatos add constraint contatos_indicado_check
      check (indicado_por_id is distinct from id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'contatos_mesclado_check') then
    alter table public.contatos add constraint contatos_mesclado_check
      check (mesclado_em_id is distinct from id);
  end if;
end $$;

create index if not exists contatos_indicado_idx
  on public.contatos (indicado_por_id) where indicado_por_id is not null;
create index if not exists contatos_mesclado_idx
  on public.contatos (mesclado_em_id) where mesclado_em_id is not null;

-- Segue o ponteiro de mescla até a ficha que vale.
create or replace function public.crm_contato_vivo(p_contato uuid) returns uuid
language sql stable
set search_path = public, extensions
as $$
  with recursive cadeia as (
    select id, mesclado_em_id, 0 as n from public.contatos where id = p_contato
    union all
    select c.id, c.mesclado_em_id, k.n + 1
      from public.contatos c join cadeia k on c.id = k.mesclado_em_id
     where k.n < 20
  )
  select id from cadeia where mesclado_em_id is null order by n desc limit 1
$$;

-- Produto: o tipo diz o que ele é (curso, mentoria, serviço...).
alter table public.crm_produtos add column if not exists tipo text not null default 'curso';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'crm_produtos_tipo_check') then
    alter table public.crm_produtos add constraint crm_produtos_tipo_check
      check (tipo in ('curso', 'mentoria', 'servico', 'evento', 'assinatura'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'crm_produtos_id_cliente') then
    alter table public.crm_produtos add constraint crm_produtos_id_cliente unique (id, cliente_id);
  end if;
end $$;

-- Segmentos salvos: o filtro fica guardado, o resultado é calculado na hora.
create table if not exists public.crm_segmentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  nome text not null check (length(btrim(nome)) > 0),
  filtro jsonb not null,
  criado_por text,
  criado_em timestamptz not null default now(),
  unique (cliente_id, nome)
);
alter table public.crm_segmentos enable row level security;

-- ---------------------------------------------------------------------------
-- 2. Consentimento por finalidade (LGPD)
--
-- Cada concessão ou revogação é uma linha nova: o histórico é a prova.
-- `opt_out` em `contatos` continua sendo a chave que o disparo olha; os dois
-- andam juntos (gatilhos abaixo): revogar `marketing_whatsapp` liga o opt_out,
-- e quem sai pelo opt_out ganha a linha de revogação.
-- ---------------------------------------------------------------------------

create table if not exists public.crm_consentimentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  finalidade text not null,
  base_legal text not null,
  concedido boolean not null,
  fonte text not null,
  evidencia text,
  registrado_por text,
  registrado_em timestamptz not null default now(),
  -- now() é o início da transação: duas linhas gravadas juntas empatam em
  -- registrado_em. `seq` desempata pela ordem real, para que "o consentimento
  -- atual" nunca dependa de sorte.
  seq bigint generated always as identity,
  unique (id, cliente_id),
  constraint crm_consentimentos_finalidade_check
    check (finalidade in ('marketing_email', 'marketing_whatsapp', 'depoimento_publico',
                          'uso_imagem', 'perfilamento_ia')),
  constraint crm_consentimentos_base_check
    check (base_legal in ('consentimento', 'execucao_contrato', 'legitimo_interesse', 'obrigacao_legal')),
  constraint crm_consentimentos_contato_mesma_empresa
    foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id)
);
create index if not exists crm_consentimentos_contato_idx
  on public.crm_consentimentos (contato_id, finalidade, registrado_em desc, seq desc);
alter table public.crm_consentimentos enable row level security;
create or replace trigger crm_consentimentos_imutavel
  before update or delete on public.crm_consentimentos
  for each row execute function public.crm_tg_somente_insercao();

create or replace view public.crm_consentimento_atual as
select distinct on (contato_id, finalidade)
       cliente_id, contato_id, finalidade, base_legal, concedido, registrado_em
  from public.crm_consentimentos
 order by contato_id, finalidade, registrado_em desc, seq desc;

create or replace function public.crm_tem_consentimento(p_contato uuid, p_finalidade text)
returns boolean language sql stable
set search_path = public, extensions
as $$
  select coalesce((select concedido from public.crm_consentimentos
                    where contato_id = p_contato and finalidade = p_finalidade
                    order by registrado_em desc, seq desc limit 1), false)
$$;

-- Consentimento de WhatsApp manda no opt_out.
create or replace function public.crm_tg_consentimento_whatsapp() returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if new.finalidade = 'marketing_whatsapp' then
    update public.contatos set opt_out = not new.concedido
     where id = new.contato_id and cliente_id = new.cliente_id
       and opt_out is distinct from (not new.concedido);
  end if;
  return null;
end $$;
create or replace trigger crm_consentimento_whatsapp
  after insert on public.crm_consentimentos
  for each row execute function public.crm_tg_consentimento_whatsapp();

-- E o opt_out vira linha de histórico (a saída por "SAIR" também é revogação).
create or replace function public.crm_tg_opt_out() returns trigger
language plpgsql
set search_path = public, extensions
as $$
declare
  ultimo boolean;
begin
  select concedido into ultimo from public.crm_consentimentos
   where contato_id = new.id and finalidade = 'marketing_whatsapp'
   order by registrado_em desc, seq desc limit 1;
  if new.opt_out and ultimo is distinct from false then
    insert into public.crm_consentimentos (cliente_id, contato_id, finalidade, base_legal, concedido, fonte)
    values (new.cliente_id, new.id, 'marketing_whatsapp', 'consentimento', false, 'opt_out');
  elsif not new.opt_out and ultimo = false then
    insert into public.crm_consentimentos (cliente_id, contato_id, finalidade, base_legal, concedido, fonte)
    values (new.cliente_id, new.id, 'marketing_whatsapp', 'consentimento', true, 'opt_out_removido');
  end if;

  -- Ficha já juntada a outra continua existindo com o telefone antigo, e quem
  -- escreve por ele ("SAIR") cai nela. Pedir para sair vale para a pessoa
  -- inteira: o opt_out sobe para a ficha viva (que grava a própria revogação
  -- pelo gatilho acima). O caminho contrário não sobe: voltar a receber
  -- precisa de autorização na ficha que vale.
  if new.opt_out and new.mesclado_em_id is not null then
    update public.contatos set opt_out = true
     where id = public.crm_contato_vivo(new.id) and cliente_id = new.cliente_id and id <> new.id and not opt_out;
  end if;
  return null;
end $$;
create or replace trigger crm_opt_out_novo
  after insert on public.contatos
  for each row when (new.opt_out)
  execute function public.crm_tg_opt_out();
create or replace trigger crm_opt_out_mudou
  after update of opt_out on public.contatos
  for each row when (old.opt_out is distinct from new.opt_out)
  execute function public.crm_tg_opt_out();

-- ---------------------------------------------------------------------------
-- 3. Jornada: lead, aluno, ex-aluno, cliente, parceiro
--
-- A etapa atual é sempre calculada dos fatos (view crm_contato_papeis). Esta
-- tabela só guarda QUANDO cada uma começou, para medir o tempo entre elas.
-- ---------------------------------------------------------------------------

create table if not exists public.crm_jornada (
  id bigint generated always as identity primary key,
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  etapa text not null,
  motivo text not null,
  ocorreu_em timestamptz not null default now(),
  constraint crm_jornada_etapa_check
    check (etapa in ('lead', 'aluno', 'ex_aluno', 'cliente', 'parceiro')),
  constraint crm_jornada_contato_mesma_empresa
    foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade
);
create index if not exists crm_jornada_contato_idx
  on public.crm_jornada (contato_id, ocorreu_em);
alter table public.crm_jornada enable row level security;

create or replace function public.crm_tg_contato_lead() returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  insert into public.crm_jornada (cliente_id, contato_id, etapa, motivo)
  values (new.cliente_id, new.id, 'lead', 'contato_criado');
  return null;
end $$;
create or replace trigger crm_contato_lead
  after insert on public.contatos
  for each row execute function public.crm_tg_contato_lead();

-- Quem já existia antes deste arquivo também começou como lead.
insert into public.crm_jornada (cliente_id, contato_id, etapa, motivo, ocorreu_em)
select c.cliente_id, c.id, 'lead', 'contato_existente', c.criado_em
  from public.contatos c
 where not exists (select 1 from public.crm_jornada j where j.contato_id = c.id);

-- ---------------------------------------------------------------------------
-- 4. Empresas (quem paga nem sempre é quem estuda ou usa)
-- ---------------------------------------------------------------------------

create table if not exists public.crm_empresas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  razao_social text not null,
  nome_fantasia text,
  cnpj char(14) check (cnpj is null or cnpj ~ '^[0-9]{14}$'),
  segmento text,
  campos jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, cliente_id),
  unique (cliente_id, cnpj)
);
alter table public.crm_empresas enable row level security;
create or replace trigger crm_empresas_atualizado
  before update on public.crm_empresas
  for each row execute function public.crm_tg_atualizado_em();

create table if not exists public.crm_contato_empresa (
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  empresa_id uuid not null,
  papel text not null check (papel in ('decisor', 'financeiro', 'operacional', 'socio', 'outro')),
  cargo text,
  desde date,
  ate date,
  primary key (contato_id, empresa_id, papel),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade,
  foreign key (empresa_id, cliente_id) references public.crm_empresas(id, cliente_id) on delete cascade
);
alter table public.crm_contato_empresa enable row level security;

-- ---------------------------------------------------------------------------
-- 5. Turmas, contratos, pedidos e pagamentos
-- ---------------------------------------------------------------------------

create table if not exists public.crm_turmas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  produto_id uuid not null,
  nome text not null,
  inicio date,
  fim date,
  status text not null default 'planejada'
    check (status in ('planejada', 'em_andamento', 'concluida', 'cancelada')),
  criado_em timestamptz not null default now(),
  unique (id, cliente_id),
  unique (produto_id, nome),
  check (fim is null or inicio is null or fim >= inicio),
  foreign key (produto_id, cliente_id) references public.crm_produtos(id, cliente_id)
);
alter table public.crm_turmas enable row level security;

create table if not exists public.crm_contratos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid,
  empresa_id uuid,
  produto_id uuid not null,
  valor_mensal numeric(12,2) check (valor_mensal >= 0),
  valor_total numeric(12,2) check (valor_total >= 0),
  inicio date not null,
  fim date,
  status text not null default 'ativo'
    check (status in ('proposta', 'ativo', 'encerrado', 'cancelado')),
  documento_url text,
  criado_em timestamptz not null default now(),
  unique (id, cliente_id),
  check (contato_id is not null or empresa_id is not null),
  check (fim is null or fim >= inicio),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id),
  foreign key (empresa_id, cliente_id) references public.crm_empresas(id, cliente_id),
  foreign key (produto_id, cliente_id) references public.crm_produtos(id, cliente_id)
);
create index if not exists crm_contratos_contato on public.crm_contratos (contato_id);
alter table public.crm_contratos enable row level security;
create or replace trigger crm_contratos_auditoria
  after insert or update or delete on public.crm_contratos
  for each row execute function public.crm_tg_auditoria();

create or replace function public.crm_tg_contrato_etapa() returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  -- (OLD não existe em INSERT: por isso o teste é aninhado, não um OR)
  if tg_op = 'UPDATE' then
    if old.status = 'ativo' then return null; end if;
  end if;
  if new.status = 'ativo' then
    insert into public.crm_jornada (cliente_id, contato_id, etapa, motivo)
    select new.cliente_id, x.cid, 'cliente', 'contrato:' || new.id
      from (select new.contato_id as cid
            union
            select ce.contato_id from public.crm_contato_empresa ce
             where ce.empresa_id = new.empresa_id and ce.ate is null) x
     where x.cid is not null;
  end if;
  return null;
end $$;
create or replace trigger crm_contrato_etapa
  after insert or update of status on public.crm_contratos
  for each row execute function public.crm_tg_contrato_etapa();

create table if not exists public.crm_pedidos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  empresa_id uuid,
  contrato_id uuid,
  negocio_id uuid references public.crm_negocios(id) on delete set null,
  status text not null default 'aberto'
    check (status in ('aberto', 'pago', 'parcial', 'cancelado', 'reembolsado')),
  total numeric(12,2) not null check (total >= 0),
  plataforma text,
  id_externo text,
  criado_em timestamptz not null default now(),
  unique (id, cliente_id),
  unique (cliente_id, plataforma, id_externo),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id),
  foreign key (empresa_id, cliente_id) references public.crm_empresas(id, cliente_id),
  foreign key (contrato_id, cliente_id) references public.crm_contratos(id, cliente_id)
);
create index if not exists crm_pedidos_contato on public.crm_pedidos (contato_id);
create index if not exists crm_pedidos_contrato on public.crm_pedidos (contrato_id) where contrato_id is not null;
alter table public.crm_pedidos enable row level security;
create or replace trigger crm_pedidos_auditoria
  after insert or update or delete on public.crm_pedidos
  for each row execute function public.crm_tg_auditoria();

create table if not exists public.crm_pedido_itens (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  pedido_id uuid not null,
  produto_id uuid not null,
  turma_id uuid,
  quantidade integer not null default 1 check (quantidade > 0),
  -- valor total do item, já com desconto
  valor numeric(12,2) not null check (valor >= 0),
  unique (id, cliente_id),
  foreign key (pedido_id, cliente_id) references public.crm_pedidos(id, cliente_id) on delete cascade,
  foreign key (produto_id, cliente_id) references public.crm_produtos(id, cliente_id),
  foreign key (turma_id, cliente_id) references public.crm_turmas(id, cliente_id)
);
create index if not exists crm_pedido_itens_pedido on public.crm_pedido_itens (pedido_id);
alter table public.crm_pedido_itens enable row level security;

-- Movimentos financeiros. Estorno e chargeback entram com valor NEGATIVO, então
-- o LTV já sai líquido de reembolso.
create table if not exists public.crm_pagamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  pedido_id uuid not null,
  tipo text not null check (tipo in ('pagamento', 'estorno', 'chargeback')),
  valor numeric(12,2) not null,
  taxa numeric(12,2) not null default 0 check (taxa >= 0),
  parcela smallint,
  total_parcelas smallint,
  metodo text,
  pago_em timestamptz not null,
  plataforma text,
  id_externo text,
  unique (id, cliente_id),
  unique (cliente_id, plataforma, id_externo),
  check ((tipo = 'pagamento' and valor > 0) or (tipo <> 'pagamento' and valor < 0)),
  foreign key (pedido_id, cliente_id) references public.crm_pedidos(id, cliente_id)
);
create index if not exists crm_pagamentos_pedido on public.crm_pagamentos (pedido_id);
alter table public.crm_pagamentos enable row level security;
create or replace trigger crm_pagamentos_auditoria
  after insert or update or delete on public.crm_pagamentos
  for each row execute function public.crm_tg_auditoria();

-- ---------------------------------------------------------------------------
-- 6. Matrícula e experiência do aluno
-- ---------------------------------------------------------------------------

create table if not exists public.crm_matriculas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  turma_id uuid not null,
  -- sem item = bolsa ou cortesia
  pedido_item_id uuid,
  status text not null default 'ativa'
    check (status in ('ativa', 'concluida', 'desistente', 'cancelada')),
  criado_em timestamptz not null default now(),
  concluida_em timestamptz,
  unique (id, cliente_id),
  unique (contato_id, turma_id),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id),
  foreign key (turma_id, cliente_id) references public.crm_turmas(id, cliente_id),
  foreign key (pedido_item_id, cliente_id) references public.crm_pedido_itens(id, cliente_id)
);
create index if not exists crm_matriculas_turma on public.crm_matriculas (turma_id);
alter table public.crm_matriculas enable row level security;
create or replace trigger crm_matriculas_auditoria
  after insert or update or delete on public.crm_matriculas
  for each row execute function public.crm_tg_auditoria();

create or replace function public.crm_tg_matricula_etapa() returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.crm_jornada (cliente_id, contato_id, etapa, motivo)
    values (new.cliente_id, new.contato_id, 'aluno', 'matricula:' || new.id);
    if new.status = 'concluida' then   -- importação de matrícula já concluída
      insert into public.crm_jornada (cliente_id, contato_id, etapa, motivo)
      values (new.cliente_id, new.contato_id, 'ex_aluno', 'matricula_concluida:' || new.id);
    end if;
  elsif new.status = 'concluida' and old.status <> 'concluida' then
    insert into public.crm_jornada (cliente_id, contato_id, etapa, motivo)
    values (new.cliente_id, new.contato_id, 'ex_aluno', 'matricula_concluida:' || new.id);
  elsif new.status = 'ativa' and old.status <> 'ativa' then
    insert into public.crm_jornada (cliente_id, contato_id, etapa, motivo)
    values (new.cliente_id, new.contato_id, 'aluno', 'matricula_reativada:' || new.id);
  end if;
  return null;
end $$;
create or replace trigger crm_matricula_etapa
  after insert or update of status on public.crm_matriculas
  for each row execute function public.crm_tg_matricula_etapa();

create table if not exists public.crm_aulas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  turma_id uuid not null,
  titulo text not null,
  data timestamptz,
  ordem smallint,
  unique (id, cliente_id),
  foreign key (turma_id, cliente_id) references public.crm_turmas(id, cliente_id) on delete cascade
);
create index if not exists crm_aulas_turma on public.crm_aulas (turma_id, ordem);
alter table public.crm_aulas enable row level security;

create table if not exists public.crm_presencas (
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  aula_id uuid not null,
  matricula_id uuid not null,
  presente boolean not null,
  registrado_em timestamptz not null default now(),
  primary key (aula_id, matricula_id),
  foreign key (aula_id, cliente_id) references public.crm_aulas(id, cliente_id) on delete cascade,
  foreign key (matricula_id, cliente_id) references public.crm_matriculas(id, cliente_id) on delete cascade
);
alter table public.crm_presencas enable row level security;

create table if not exists public.crm_progresso (
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  matricula_id uuid primary key,
  percentual numeric(5,2) not null check (percentual between 0 and 100),
  atualizado_em timestamptz not null default now(),
  foreign key (matricula_id, cliente_id) references public.crm_matriculas(id, cliente_id) on delete cascade
);
alter table public.crm_progresso enable row level security;

create table if not exists public.crm_nps (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  turma_id uuid,
  contrato_id uuid,
  nota smallint not null check (nota between 0 and 10),
  comentario text,
  respondido_em timestamptz not null default now(),
  unique (id, cliente_id),
  -- NPS é sempre de uma turma ou de um serviço
  check (turma_id is not null or contrato_id is not null),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade,
  foreign key (turma_id, cliente_id) references public.crm_turmas(id, cliente_id),
  foreign key (contrato_id, cliente_id) references public.crm_contratos(id, cliente_id)
);
create unique index if not exists crm_nps_turma_uq
  on public.crm_nps (contato_id, turma_id) where turma_id is not null;
create unique index if not exists crm_nps_contrato_uq
  on public.crm_nps (contato_id, contrato_id) where contrato_id is not null;
alter table public.crm_nps enable row level security;

create table if not exists public.crm_resultados (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  matricula_id uuid,
  descricao text not null,
  metrica text,
  valor_antes numeric,
  valor_depois numeric,
  registrado_em timestamptz not null default now(),
  unique (id, cliente_id),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade,
  foreign key (matricula_id, cliente_id) references public.crm_matriculas(id, cliente_id)
);
create index if not exists crm_resultados_contato on public.crm_resultados (contato_id);
alter table public.crm_resultados enable row level security;

-- Depoimento só vai ao público com consentimento concedido, do próprio contato,
-- para a finalidade certa, e que não tenha sido revogado depois.
create table if not exists public.crm_depoimentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  resultado_id uuid,
  texto text,
  midia_url text,
  consentimento_id uuid,
  publicado boolean not null default false,
  criado_em timestamptz not null default now(),
  unique (id, cliente_id),
  check (texto is not null or midia_url is not null),
  check (not publicado or consentimento_id is not null),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade,
  foreign key (resultado_id, cliente_id) references public.crm_resultados(id, cliente_id),
  foreign key (consentimento_id, cliente_id) references public.crm_consentimentos(id, cliente_id)
);
alter table public.crm_depoimentos enable row level security;

create or replace function public.crm_tg_depoimento_consentimento() returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if new.publicado then
    if not exists (
      select 1 from public.crm_consentimentos c
       where c.id = new.consentimento_id
         and c.contato_id = new.contato_id
         and c.finalidade in ('depoimento_publico', 'uso_imagem')
         and c.concedido
    ) then
      raise exception 'Depoimento só pode ser publicado com consentimento concedido do próprio contato';
    end if;
    if not public.crm_tem_consentimento(
         new.contato_id, (select finalidade from public.crm_consentimentos where id = new.consentimento_id)) then
      raise exception 'O consentimento do depoimento foi revogado';
    end if;
  end if;
  return new;
end $$;
create or replace trigger crm_depoimento_consentimento
  before insert or update on public.crm_depoimentos
  for each row execute function public.crm_tg_depoimento_consentimento();

-- Revogar o consentimento despublica os depoimentos que dependiam dele.
create or replace function public.crm_tg_consentimento_revogado() returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if not new.concedido and new.finalidade in ('depoimento_publico', 'uso_imagem') then
    update public.crm_depoimentos d set publicado = false
      from public.crm_consentimentos c
     where d.contato_id = new.contato_id and d.publicado
       and c.id = d.consentimento_id and c.finalidade = new.finalidade;
  end if;
  return null;
end $$;
create or replace trigger crm_consentimento_revogado
  after insert on public.crm_consentimentos
  for each row execute function public.crm_tg_consentimento_revogado();

-- ---------------------------------------------------------------------------
-- 7. Scores e próxima melhor oferta
-- ---------------------------------------------------------------------------

-- Os scores por tipo convivem com `contatos.score` (o inteiro que já existe).
create table if not exists public.crm_scores (
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  tipo text not null check (tipo in ('engajamento', 'propensao_compra', 'risco_churn',
                                     'potencial_indicacao', 'fit')),
  valor numeric(5,2) not null check (valor between 0 and 100),
  -- de onde veio o número
  explicacao jsonb not null default '{}'::jsonb,
  calculado_em timestamptz not null default now(),
  primary key (contato_id, tipo),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade
);
alter table public.crm_scores enable row level security;

create table if not exists public.crm_proximas_ofertas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  produto_id uuid not null,
  motivo text not null,
  status text not null default 'sugerida'
    check (status in ('sugerida', 'ofertada', 'aceita', 'recusada', 'expirada')),
  sugerida_em timestamptz not null default now(),
  -- quando vira venda
  pedido_id uuid,
  unique (id, cliente_id),
  check (status <> 'aceita' or pedido_id is not null),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade,
  foreign key (produto_id, cliente_id) references public.crm_produtos(id, cliente_id),
  foreign key (pedido_id, cliente_id) references public.crm_pedidos(id, cliente_id)
);
create index if not exists crm_proximas_ofertas_contato on public.crm_proximas_ofertas (contato_id, status);
-- no máximo uma sugestão em aberto por contato e produto
create unique index if not exists crm_proximas_ofertas_aberta_uq
  on public.crm_proximas_ofertas (contato_id, produto_id) where status in ('sugerida', 'ofertada');
alter table public.crm_proximas_ofertas enable row level security;

-- ---------------------------------------------------------------------------
-- 8. Indicação e comissão
-- ---------------------------------------------------------------------------

create table if not exists public.crm_indicacoes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  indicador_id uuid not null,
  -- cada lead tem um indicador
  indicado_id uuid not null unique,
  status text not null default 'recebida'
    check (status in ('recebida', 'em_negociacao', 'convertida', 'perdida')),
  criado_em timestamptz not null default now(),
  unique (id, cliente_id),
  check (indicador_id <> indicado_id),
  foreign key (indicador_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade,
  foreign key (indicado_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade
);
create index if not exists crm_indicacoes_indicador on public.crm_indicacoes (indicador_id);
alter table public.crm_indicacoes enable row level security;

-- Mantém a indicação e `contatos.indicado_por_id` em sincronia, e marca o parceiro.
create or replace function public.crm_tg_indicacao() returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  update public.contatos set indicado_por_id = new.indicador_id
   where id = new.indicado_id and indicado_por_id is distinct from new.indicador_id;
  insert into public.crm_jornada (cliente_id, contato_id, etapa, motivo)
  select new.cliente_id, new.indicador_id, 'parceiro', 'indicacao:' || new.id
   where not exists (select 1 from public.crm_jornada
                      where contato_id = new.indicador_id and etapa = 'parceiro');
  return null;
end $$;
create or replace trigger crm_indicacao_sync
  after insert on public.crm_indicacoes
  for each row execute function public.crm_tg_indicacao();

create table if not exists public.crm_comissoes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  indicacao_id uuid not null,
  pedido_id uuid,
  contrato_id uuid,
  valor numeric(12,2) not null check (valor > 0),
  status text not null default 'prevista'
    check (status in ('prevista', 'aprovada', 'paga', 'cancelada')),
  paga_em timestamptz,
  unique (id, cliente_id),
  check (pedido_id is not null or contrato_id is not null),
  check ((status = 'paga') = (paga_em is not null)),
  foreign key (indicacao_id, cliente_id) references public.crm_indicacoes(id, cliente_id),
  foreign key (pedido_id, cliente_id) references public.crm_pedidos(id, cliente_id),
  foreign key (contrato_id, cliente_id) references public.crm_contratos(id, cliente_id)
);
alter table public.crm_comissoes enable row level security;
create or replace trigger crm_comissoes_auditoria
  after insert or update or delete on public.crm_comissoes
  for each row execute function public.crm_tg_auditoria();

-- ---------------------------------------------------------------------------
-- 9. IA: memória do contato e mensagem sugerida
--
-- A memória só existe para quem consentiu com perfilamento por IA. A mensagem
-- sugerida nunca sai sem aprovação de uma pessoa e sem o consentimento do canal.
-- (`crm_ia_sugestoes`, que já existe, é outra coisa: classificação e pontuação
-- de negócio.)
-- ---------------------------------------------------------------------------

create table if not exists public.crm_memoria_ia (
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid primary key,
  resumo text not null,
  -- [{"fato": "...", "origem": "..."}]
  fatos jsonb not null default '[]'::jsonb,
  -- última interação considerada
  ate_interacao_em timestamptz not null,
  modelo text,
  gerado_em timestamptz not null default now(),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade
);
alter table public.crm_memoria_ia enable row level security;

create or replace function public.crm_tg_memoria_ia_consentimento() returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if not public.crm_tem_consentimento(new.contato_id, 'perfilamento_ia') then
    raise exception 'Contato % sem consentimento para perfilamento_ia', new.contato_id;
  end if;
  return new;
end $$;
create or replace trigger crm_memoria_ia_consentimento
  before insert or update on public.crm_memoria_ia
  for each row execute function public.crm_tg_memoria_ia_consentimento();

create table if not exists public.crm_mensagens_sugeridas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  contato_id uuid not null,
  canal text not null check (canal in ('whatsapp', 'email')),
  finalidade text not null check (finalidade in ('atendimento', 'marketing')),
  conteudo text not null,
  status text not null default 'pendente'
    check (status in ('pendente', 'aprovada', 'rejeitada', 'enviada')),
  aprovado_por text,
  aprovado_em timestamptz,
  enviado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (id, cliente_id),
  check (status not in ('aprovada', 'enviada') or (aprovado_por is not null and aprovado_em is not null)),
  check ((status = 'enviada') = (enviado_em is not null)),
  foreign key (contato_id, cliente_id) references public.contatos(id, cliente_id) on delete cascade
);
create index if not exists crm_mensagens_sugeridas_contato on public.crm_mensagens_sugeridas (contato_id, status);
alter table public.crm_mensagens_sugeridas enable row level security;

create or replace function public.crm_tg_mensagem_sugerida_envio() returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if new.status = 'enviada' then
    if exists (select 1 from public.contatos where id = new.contato_id and anonimizado_em is not null) then
      raise exception 'Contato % foi anonimizado', new.contato_id;
    end if;
    if new.finalidade = 'marketing'
       and not public.crm_tem_consentimento(new.contato_id, 'marketing_' || new.canal) then
      raise exception 'Contato % sem consentimento para marketing_%', new.contato_id, new.canal;
    end if;
  end if;
  return new;
end $$;
create or replace trigger crm_mensagem_sugerida_envio
  before insert or update of status on public.crm_mensagens_sugeridas
  for each row execute function public.crm_tg_mensagem_sugerida_envio();

-- ---------------------------------------------------------------------------
-- 10. Visões (sempre calculadas, nunca guardadas)
-- ---------------------------------------------------------------------------

-- Papéis atuais do contato, vindos dos fatos. Uma pessoa pode ter vários.
-- Lead = ainda não comprou, não se matriculou e não tem contrato.
create or replace view public.crm_contato_papeis as
select c.cliente_id, c.id as contato_id, c.nome,
       exists (select 1 from public.crm_matriculas m
                where m.contato_id = c.id and m.status = 'ativa') as aluno,
       exists (select 1 from public.crm_matriculas m
                where m.contato_id = c.id and m.status = 'concluida') as ex_aluno,
       exists (select 1 from public.crm_contratos ct
                left join public.crm_contato_empresa ce on ce.empresa_id = ct.empresa_id and ce.ate is null
                where ct.status = 'ativo' and (ct.contato_id = c.id or ce.contato_id = c.id)) as cliente,
       exists (select 1 from public.contatos i
                where i.indicado_por_id = c.id and i.mesclado_em_id is null) as parceiro,
       (not exists (select 1 from public.crm_pedidos p
                     where p.contato_id = c.id and p.status in ('pago', 'parcial'))
        and not exists (select 1 from public.crm_matriculas m where m.contato_id = c.id)
        and not exists (select 1 from public.crm_contratos ct
                         left join public.crm_contato_empresa ce on ce.empresa_id = ct.empresa_id and ce.ate is null
                         where ct.status in ('ativo', 'encerrado')
                           and (ct.contato_id = c.id or ce.contato_id = c.id))) as lead
  from public.contatos c
 where c.mesclado_em_id is null and c.anonimizado_em is null;

-- LTV: bruto = antes das taxas; líquido = menos as taxas. Estornos entram
-- negativos, então os dois já descontam reembolso.
create or replace view public.crm_contato_ltv as
select c.cliente_id, c.id as contato_id,
       coalesce(sum(pg.valor), 0)::numeric(12,2) as ltv_bruto,
       coalesce(sum(pg.valor - pg.taxa), 0)::numeric(12,2) as ltv_liquido,
       count(distinct p.id) filter (where p.status in ('pago', 'parcial')) as pedidos_pagos,
       min(pg.pago_em) as primeira_compra,
       max(pg.pago_em) as ultima_compra
  from public.contatos c
  left join public.crm_pedidos p on p.contato_id = c.id
  left join public.crm_pagamentos pg on pg.pedido_id = p.id
 where c.mesclado_em_id is null
 group by c.cliente_id, c.id;

-- Perfil vivo: dos contatos com conversa nos últimos 90 dias, quantos têm
-- origem, dor e objetivo preenchidos.
create or replace view public.crm_gate_perfil_vivo as
select c.cliente_id,
       count(*) as contatos_ativos,
       count(*) filter (where c.origem_id is not null
                          and nullif(btrim(c.dor), '') is not null
                          and nullif(btrim(c.objetivo), '') is not null) as completos,
       round(100.0 * count(*) filter (where c.origem_id is not null
                          and nullif(btrim(c.dor), '') is not null
                          and nullif(btrim(c.objetivo), '') is not null)
             / nullif(count(*), 0), 1) as pct_completos
  from public.contatos c
 where c.mesclado_em_id is null and c.anonimizado_em is null
   and c.ultima_interacao_em >= now() - interval '90 days'
 group by c.cliente_id;

-- NPS coletado em toda turma concluída.
create or replace view public.crm_gate_nps_turma as
select t.cliente_id, t.id as turma_id, t.nome,
       count(m.id) as alunos,
       count(n.id) as com_nps,
       round(100.0 * count(n.id) / nullif(count(m.id), 0), 1) as pct_nps,
       round(avg(n.nota), 1) as nota_media
  from public.crm_turmas t
  join public.crm_matriculas m on m.turma_id = t.id and m.status in ('ativa', 'concluida')
  left join public.crm_nps n on n.turma_id = t.id and n.contato_id = m.contato_id
 where t.status = 'concluida'
 group by t.cliente_id, t.id, t.nome;

-- Cada turma em números, para a tela de turmas. NPS no sentido de verdade
-- (% de notas 9 e 10 menos % de notas 0 a 6) e a média das notas ao lado.
create or replace view public.crm_turma_resumo as
select t.cliente_id, t.id as turma_id,
       m.ativas, m.concluidas, m.saidas,
       n.respostas as respostas_nps, n.nota_media, n.nps
  from public.crm_turmas t
  cross join lateral (
    select count(*) filter (where status = 'ativa') as ativas,
           count(*) filter (where status = 'concluida') as concluidas,
           count(*) filter (where status in ('desistente', 'cancelada')) as saidas
      from public.crm_matriculas where turma_id = t.id) m
  cross join lateral (
    select count(*) as respostas,
           round(avg(nota), 1) as nota_media,
           case when count(*) = 0 then null
                else round(100.0 * (count(*) filter (where nota >= 9) - count(*) filter (where nota <= 6))
                           / count(*), 0) end as nps
      from public.crm_nps where turma_id = t.id) n;

-- ---------------------------------------------------------------------------
-- 11. Regras de várias etapas (chamadas por rpc)
-- ---------------------------------------------------------------------------

-- Venda aprovada: pedido + pagamento (+ item, se o produto é conhecido, e
-- matrícula, se a venda é de turma). Produto desconhecido não perde receita:
-- o pedido e o pagamento entram do mesmo jeito e o LTV conta.
-- Idempotente: a mesma venda (plataforma + id_externo) devolve o mesmo pedido.
drop function if exists public.crm_registrar_venda(uuid, uuid, uuid, numeric, text, text, timestamptz, uuid, text, numeric, uuid, text);
create or replace function public.crm_registrar_venda(
  p_cliente uuid, p_contato uuid, p_valor numeric,
  p_plataforma text, p_id_externo text,
  p_produto uuid default null, p_pago_em timestamptz default now(),
  p_turma uuid default null, p_metodo text default null, p_taxa numeric default 0,
  p_negocio uuid default null, p_ator text default null)
returns uuid
language plpgsql
set search_path = public, extensions
as $$
declare
  v_pedido uuid;
  v_item uuid;
begin
  perform set_config('crm.ator', coalesce(p_ator, ''), true);

  if not exists (select 1 from public.contatos
                  where id = p_contato and cliente_id = p_cliente
                    and mesclado_em_id is null and anonimizado_em is null) then
    raise exception 'Contato % não existe, foi mesclado ou anonimizado', p_contato;
  end if;

  insert into public.crm_pedidos (cliente_id, contato_id, negocio_id, status, total, plataforma, id_externo)
  values (p_cliente, p_contato, p_negocio, 'pago', p_valor, p_plataforma, p_id_externo)
  on conflict (cliente_id, plataforma, id_externo) do nothing
  returning id into v_pedido;

  if v_pedido is null then   -- a mesma venda de novo
    select id into v_pedido from public.crm_pedidos
     where cliente_id = p_cliente and plataforma is not distinct from p_plataforma
       and id_externo = p_id_externo;
    return v_pedido;
  end if;

  if p_produto is not null then
    insert into public.crm_pedido_itens (cliente_id, pedido_id, produto_id, turma_id, valor)
    values (p_cliente, v_pedido, p_produto, p_turma, p_valor)
    returning id into v_item;
  end if;

  if p_valor > 0 then
    insert into public.crm_pagamentos (cliente_id, pedido_id, tipo, valor, taxa, metodo, pago_em, plataforma, id_externo)
    values (p_cliente, v_pedido, 'pagamento', p_valor, coalesce(p_taxa, 0), p_metodo, p_pago_em, p_plataforma, p_id_externo);
  end if;

  if p_turma is not null then
    insert into public.crm_matriculas (cliente_id, contato_id, turma_id, pedido_item_id)
    values (p_cliente, p_contato, p_turma, v_item)
    on conflict (contato_id, turma_id) do update
       set status = 'ativa', pedido_item_id = excluded.pedido_item_id
     where public.crm_matriculas.status in ('cancelada', 'desistente');
  end if;

  return v_pedido;
end $$;

-- Reembolso: estorna o que foi pago, marca o pedido e cancela a matrícula que
-- ainda estava ativa. Devolve null se a venda nunca foi registrada.
create or replace function public.crm_registrar_estorno(
  p_cliente uuid, p_plataforma text, p_id_externo text,
  p_em timestamptz default now(), p_ator text default null)
returns uuid
language plpgsql
set search_path = public, extensions
as $$
declare
  v_pedido uuid;
  v_status text;
  v_pago numeric(12,2);
begin
  perform set_config('crm.ator', coalesce(p_ator, ''), true);

  select id, status into v_pedido, v_status from public.crm_pedidos
   where cliente_id = p_cliente and plataforma is not distinct from p_plataforma
     and id_externo = p_id_externo
   for update;
  if v_pedido is null then return null; end if;
  if v_status = 'reembolsado' then return v_pedido; end if;

  select coalesce(sum(valor), 0) into v_pago from public.crm_pagamentos where pedido_id = v_pedido;
  if v_pago > 0 then
    insert into public.crm_pagamentos (cliente_id, pedido_id, tipo, valor, pago_em, plataforma, id_externo)
    values (p_cliente, v_pedido, 'estorno', -v_pago, p_em, p_plataforma, p_id_externo || ':estorno');
  end if;

  update public.crm_pedidos set status = 'reembolsado' where id = v_pedido;

  update public.crm_matriculas m set status = 'cancelada'
    from public.crm_pedido_itens i
   where i.pedido_id = v_pedido and m.pedido_item_id = i.id and m.status = 'ativa';

  return v_pedido;
end $$;

-- Ações da equipe sobre a ficha (painel). Todas recusam contato mesclado ou
-- anonimizado e gravam o autor onde a tabela guarda (consentimento) ou na
-- auditoria (matrícula).

-- Consentimento ou revogação. Sempre uma linha nova: o histórico é a prova. O
-- gatilho do WhatsApp mantém o `opt_out` em dia.
create or replace function public.crm_registrar_consentimento(
  p_cliente uuid, p_contato uuid, p_finalidade text, p_concedido boolean,
  p_base_legal text default 'consentimento', p_fonte text default 'painel',
  p_evidencia text default null, p_ator text default null)
returns uuid
language plpgsql
set search_path = public, extensions
as $$
declare
  v_id uuid;
begin
  if not exists (select 1 from public.contatos
                  where id = p_contato and cliente_id = p_cliente
                    and mesclado_em_id is null and anonimizado_em is null) then
    raise exception 'Contato % não existe, foi mesclado ou anonimizado', p_contato;
  end if;
  insert into public.crm_consentimentos
    (cliente_id, contato_id, finalidade, base_legal, concedido, fonte, evidencia, registrado_por)
  values (p_cliente, p_contato, p_finalidade, p_base_legal, p_concedido, p_fonte,
          nullif(btrim(p_evidencia), ''), p_ator)
  returning id into v_id;
  return v_id;
end $$;

-- Matrícula feita à mão (bolsa, cortesia, venda fora da plataforma). Só em
-- turma que ainda não terminou. Quem desistiu ou foi cancelado volta a ativo;
-- quem já está ativo ou concluiu não muda, e a chamada devolve a mesma
-- matrícula.
create or replace function public.crm_matricular(
  p_cliente uuid, p_contato uuid, p_turma uuid, p_ator text default null)
returns uuid
language plpgsql
set search_path = public, extensions
as $$
declare
  v_id uuid;
begin
  perform set_config('crm.ator', coalesce(p_ator, ''), true);

  if not exists (select 1 from public.contatos
                  where id = p_contato and cliente_id = p_cliente
                    and mesclado_em_id is null and anonimizado_em is null) then
    raise exception 'Contato % não existe, foi mesclado ou anonimizado', p_contato;
  end if;
  if not exists (select 1 from public.crm_turmas
                  where id = p_turma and cliente_id = p_cliente
                    and status in ('planejada', 'em_andamento')) then
    raise exception 'Turma % não existe ou já terminou', p_turma;
  end if;

  insert into public.crm_matriculas (cliente_id, contato_id, turma_id)
  values (p_cliente, p_contato, p_turma)
  on conflict (contato_id, turma_id) do update
     set status = 'ativa', concluida_em = null
   where public.crm_matriculas.status in ('cancelada', 'desistente')
  returning id into v_id;

  if v_id is null then   -- já estava ativa ou concluída
    select id into v_id from public.crm_matriculas
     where contato_id = p_contato and turma_id = p_turma;
  end if;
  return v_id;
end $$;

-- Muda o estado de uma matrícula (concluir, marcar desistência, cancelar,
-- reativar). `concluida_em` acompanha. A jornada (aluno / ex-aluno) é
-- atualizada pelo gatilho da matrícula.
create or replace function public.crm_mudar_matricula(
  p_cliente uuid, p_matricula uuid, p_status text, p_ator text default null)
returns void
language plpgsql
set search_path = public, extensions
as $$
begin
  perform set_config('crm.ator', coalesce(p_ator, ''), true);

  if p_status not in ('ativa', 'concluida', 'desistente', 'cancelada') then
    raise exception 'Estado de matrícula inválido: %', p_status;
  end if;
  update public.crm_matriculas
     set status = p_status,
         concluida_em = case when p_status = 'concluida' then coalesce(concluida_em, now()) else null end
   where id = p_matricula and cliente_id = p_cliente;
  if not found then
    raise exception 'Matrícula % não existe', p_matricula;
  end if;
end $$;

-- Encerra a turma e conclui as matrículas que ainda estavam ativas: quem estava
-- cursando vira ex-aluno (a jornada é feita pelo gatilho da matrícula).
-- Devolve quantos alunos concluíram.
create or replace function public.crm_concluir_turma(
  p_cliente uuid, p_turma uuid, p_ator text default null)
returns integer
language plpgsql
set search_path = public, extensions
as $$
declare
  v_n integer;
begin
  perform set_config('crm.ator', coalesce(p_ator, ''), true);

  update public.crm_turmas set status = 'concluida'
   where id = p_turma and cliente_id = p_cliente and status in ('planejada', 'em_andamento');
  if not found then
    raise exception 'Turma % não existe ou já terminou', p_turma;
  end if;

  update public.crm_matriculas
     set status = 'concluida', concluida_em = coalesce(concluida_em, now())
   where turma_id = p_turma and cliente_id = p_cliente and status = 'ativa';
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- NPS de uma turma. Só quem está (ou esteve) matriculado responde; responder de
-- novo corrige a nota anterior.
create or replace function public.crm_registrar_nps(
  p_cliente uuid, p_contato uuid, p_turma uuid, p_nota integer, p_comentario text default null)
returns uuid
language plpgsql
set search_path = public, extensions
as $$
declare
  v_id uuid;
begin
  if not exists (select 1 from public.contatos
                  where id = p_contato and cliente_id = p_cliente
                    and mesclado_em_id is null and anonimizado_em is null) then
    raise exception 'Contato % não existe, foi mesclado ou anonimizado', p_contato;
  end if;
  if p_nota is null or p_nota not between 0 and 10 then
    raise exception 'A nota do NPS vai de 0 a 10';
  end if;
  if not exists (select 1 from public.crm_matriculas
                  where contato_id = p_contato and turma_id = p_turma and cliente_id = p_cliente
                    and status in ('ativa', 'concluida')) then
    raise exception 'Contato % não está matriculado na turma %', p_contato, p_turma;
  end if;

  insert into public.crm_nps (cliente_id, contato_id, turma_id, nota, comentario)
  values (p_cliente, p_contato, p_turma, p_nota, nullif(btrim(p_comentario), ''))
  on conflict (contato_id, turma_id) where turma_id is not null do update
     set nota = excluded.nota, comentario = excluded.comentario, respondido_em = now()
  returning id into v_id;
  return v_id;
end $$;

-- Mescla duas fichas da mesma pessoa. SÓ por ação manual.
-- Move tudo para o destino e marca a origem. Conflito de chave (as duas fichas
-- tinham o mesmo score, a mesma empresa...) só é resolvido descartando a linha
-- da origem nas tabelas sem dado próprio listadas abaixo; em qualquer outra a
-- mescla aborta, em vez de apagar histórico.
create or replace function public.crm_mesclar_contatos(
  p_cliente uuid, p_origem uuid, p_destino uuid, p_ator text default null)
returns void
language plpgsql
set search_path = public, extensions
as $$
declare
  r record;
  linha record;
  descartaveis constant text[] := array['crm_contato_empresa', 'crm_scores', 'crm_memoria_ia',
                                        'crm_indicacoes', 'crm_nps', 'crm_proximas_ofertas'];
  o public.contatos;
begin
  if p_origem = p_destino then raise exception 'origem e destino iguais'; end if;
  select * into o from public.contatos
   where id = p_origem and cliente_id = p_cliente and mesclado_em_id is null and anonimizado_em is null;
  if o.id is null or not exists (select 1 from public.contatos
        where id = p_destino and cliente_id = p_cliente and mesclado_em_id is null and anonimizado_em is null) then
    raise exception 'Só é possível mesclar fichas ativas do mesmo cliente (não mescladas nem anonimizadas)';
  end if;

  perform set_config('crm.manutencao', 'on', true);
  perform set_config('crm.ator', coalesce(p_ator, ''), true);

  -- Se o destino foi indicado pela origem, a ficha não pode indicar a si mesma depois.
  update public.contatos set indicado_por_id = null
   where id = p_destino and indicado_por_id = p_origem;

  -- Toda chave estrangeira que aponta para contatos(id), seja simples ou
  -- composta (contato_id, cliente_id): troca só a coluna que aponta para o id.
  for r in
    select c.conrelid::regclass::text as tabela, cl.relname, a.attname as coluna
      from pg_constraint c
      join pg_class cl on cl.oid = c.conrelid
      cross join lateral unnest(c.conkey, c.confkey) as k(att, fatt)
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.att
     where c.contype = 'f' and c.confrelid = 'public.contatos'::regclass
       and k.fatt = (select attnum from pg_attribute
                      where attrelid = 'public.contatos'::regclass and attname = 'id')
       and not (c.conrelid = 'public.contatos'::regclass and a.attname = 'mesclado_em_id')
  loop
    begin
      execute format('update %s set %I = $1 where %I = $2', r.tabela, r.coluna, r.coluna)
        using p_destino, p_origem;
    exception when unique_violation or check_violation then
      if not (r.relname = any (descartaveis)) then raise; end if;
      -- a atualização em bloco foi desfeita: move linha a linha e descarta só as que conflitam
      for linha in execute format('select ctid as id from %s where %I = $1', r.tabela, r.coluna) using p_origem
      loop
        begin
          execute format('update %s set %I = $1 where ctid = $2', r.tabela, r.coluna)
            using p_destino, linha.id;
        exception when unique_violation or check_violation then
          execute format('delete from %s where ctid = $1', r.tabela) using linha.id;
        end;
      end loop;
    end;
  end loop;

  update public.contatos set mesclado_em_id = p_destino where id = p_origem;

  -- O destino herda o que lhe faltava (o que já tinha prevalece). Sair da lista
  -- de mensagens vale para a pessoa: se uma das fichas tinha opt_out, o destino fica com ele.
  update public.contatos d
     set email = coalesce(d.email, o2.email),
         cidade = coalesce(d.cidade, o2.cidade),
         uf = coalesce(d.uf, o2.uf),
         dor = coalesce(d.dor, o2.dor),
         objetivo = coalesce(d.objetivo, o2.objetivo),
         empresa = coalesce(d.empresa, o2.empresa),
         documento = coalesce(d.documento, o2.documento),
         origem_id = coalesce(d.origem_id, o2.origem_id),
         responsavel_id = coalesce(d.responsavel_id, o2.responsavel_id),
         indicado_por_id = coalesce(d.indicado_por_id, nullif(o2.indicado_por_id, d.id)),
         etiquetas = (select coalesce(array_agg(distinct e), '{}') from unnest(d.etiquetas || o2.etiquetas) e),
         opt_out = d.opt_out or o2.opt_out,
         campos = o2.campos || d.campos || jsonb_build_object(
           'telefones_extras',
           coalesce(d.campos -> 'telefones_extras', '[]'::jsonb) || to_jsonb(o2.telefone_e164))
    from public.contatos o2
   where d.id = p_destino and o2.id = p_origem;

  insert into public.crm_auditoria (cliente_id, ator, tabela, registro_id, acao, depois)
  values (p_cliente, p_ator, 'contatos', p_origem, 'merge', jsonb_build_object('destino', p_destino));

  perform set_config('crm.manutencao', 'off', true);
end $$;

-- LGPD, direito de exclusão: anonimiza a ficha (e as fichas que foram mescladas
-- nela), apaga o texto livre onde pode haver dado pessoal e deixa só os números
-- financeiros. Os consentimentos ficam: são a prova do que foi autorizado e revogado.
create or replace function public.crm_anonimizar_contato(
  p_cliente uuid, p_contato uuid, p_ator text default null)
returns void
language plpgsql
set search_path = public, extensions
as $$
declare
  ids uuid[];
  negocios uuid[];
  conversas_ids uuid[];
  tels text[];
  emails text[];
begin
  perform set_config('crm.ator', coalesce(p_ator, ''), true);

  with recursive arvore as (
    select id from public.contatos where id = p_contato and cliente_id = p_cliente
    union
    select c.id from public.contatos c join arvore a on c.mesclado_em_id = a.id
  )
  select array_agg(id) into ids from arvore;
  if ids is null then raise exception 'Contato % não existe', p_contato; end if;

  -- O que identifica a pessoa, antes de apagar: serve para achar o resto.
  select array_agg(distinct telefone_e164) filter (where telefone_e164 is not null),
         array_agg(distinct lower(email)) filter (where email is not null)
    into tels, emails
    from public.contatos where id = any (ids);
  select array_agg(id) into negocios from public.crm_negocios where contato_id = any (ids);
  select array_agg(distinct id) into conversas_ids from public.conversas
   where cliente_id = p_cliente
     and (telefone = any (coalesce(tels, '{}')) or contato = any (coalesce(tels, '{}'))
          or id in (select conversa_id from public.crm_negocios
                     where contato_id = any (ids) and conversa_id is not null));

  update public.vendas_eventos
     set nome = null, email = null, telefone = null, bruto = '{}'::jsonb
   where cliente_id = p_cliente
     and (negocio_id = any (coalesce(negocios, '{}'))
          or lower(email) = any (coalesce(emails, '{}'))
          or telefone = any (coalesce(tels, '{}')));

  update public.crm_negocios
     set titulo = '[anonimizado]', telefone = null, email = null, observacoes = null,
         motivo_texto = null, campos = '{}'::jsonb
   where contato_id = any (ids);
  update public.crm_notas set texto = '[anonimizado]'
   where contato_id = any (ids) or negocio_id = any (coalesce(negocios, '{}'));
  update public.crm_tarefas set titulo = '[anonimizado]', descricao = null
   where contato_id = any (ids) or negocio_id = any (coalesce(negocios, '{}'));
  update public.crm_historico set detalhe = '{}'::jsonb
   where negocio_id = any (coalesce(negocios, '{}'));

  update public.mensagens
     set conteudo = to_jsonb('[anonimizado]'::text), midia_id = null, midia_url = null, erro = null
   where conversa_id = any (coalesce(conversas_ids, '{}'));
  update public.ig_comentarios set texto = null, resposta_publica = null, ig_user_id = null
   where conversa_id = any (coalesce(conversas_ids, '{}'));
  update public.agendamentos
     set paciente_nome = 'Anonimizado', telefone = 'anonimizado', observacao = null
   where cliente_id = p_cliente
     and (conversa_id = any (coalesce(conversas_ids, '{}'))
          or telefone = any (coalesce(tels, '{}')));
  update public.conversas
     set nome_contato = 'Anonimizado', telefone = null, origem = null,
         contato = 'anonimizado:' || id
   where id = any (coalesce(conversas_ids, '{}'));
  update public.disparo_envios set telefone = 'anonimizado' where contato_id = any (ids);
  update public.comunidade_membros set email = null, nome = null, telefone = null
   where contato_id = any (ids);

  delete from public.crm_memoria_ia where contato_id = any (ids);
  update public.crm_depoimentos set publicado = false, texto = null, midia_url = 'removido'
   where contato_id = any (ids);
  update public.crm_mensagens_sugeridas set conteudo = '[anonimizado]' where contato_id = any (ids);
  update public.crm_nps set comentario = null where contato_id = any (ids);
  update public.crm_resultados set descricao = '[anonimizado]', metrica = null where contato_id = any (ids);
  update public.crm_contratos set documento_url = null where contato_id = any (ids);

  -- Por último a ficha: opt_out ligado também registra a revogação no histórico.
  update public.contatos
     set nome = 'Anonimizado', email = null, telefone_e164 = 'anonimizado:' || id,
         empresa = null, documento = null, foto_url = null, cidade = null, uf = null,
         dor = null, objetivo = null, campos = '{}'::jsonb, opt_out = true,
         anonimizado_em = coalesce(anonimizado_em, now())
   where id = any (ids);

  insert into public.crm_auditoria (cliente_id, ator, tabela, registro_id, acao)
  values (p_cliente, p_ator, 'contatos', p_contato, 'anonimizar');
end $$;

-- ---------------------------------------------------------------------------
-- 12. Gatilhos de ciclo de vida para o motor de automações (Fase 4)
-- ---------------------------------------------------------------------------
--
-- O motor (`crm_automacoes`) já existe e a fila do servidor o varre a cada 5
-- minutos. Aqui entram só os FATOS novos que ele passa a enxergar, como visões
-- (sempre calculadas, nunca guardadas): uma linha por fato, já na ficha que
-- vale (mesclada segue o ponteiro) e nunca de ficha anonimizada.
--
-- Quatro gatilhos novos: curso_concluido, nps_registrado, aluno_parado e
-- contrato_vencendo.

alter table public.crm_automacoes drop constraint if exists crm_automacoes_gatilho_check;
alter table public.crm_automacoes add constraint crm_automacoes_gatilho_check
  check (gatilho = any (array[
    'contato_novo', 'negocio_novo', 'etapa_mudou', 'etiqueta_mudou', 'responsavel_mudou',
    'sem_interacao', 'tarefa_vencida', 'venda_ganha', 'venda_perdida', 'score_atingido',
    'curso_concluido', 'nps_registrado', 'aluno_parado', 'contrato_vencendo']));

-- Matrícula concluída. O instante da conclusão faz parte do fato: quem foi
-- reativado e concluiu de novo conta como um fato novo.
create or replace view public.crm_evento_curso_concluido as
select m.cliente_id, m.id as matricula_id, v.id as contato_id, v.responsavel_id, v.score,
       m.turma_id, t.produto_id, t.nome as turma, m.concluida_em
  from public.crm_matriculas m
  join public.crm_turmas t on t.id = m.turma_id
  join public.contatos v on v.id = public.crm_contato_vivo(m.contato_id)
 where m.status = 'concluida' and m.concluida_em is not null
   and v.anonimizado_em is null;

-- NPS respondido. Responder de novo corrige a nota e renova `respondido_em`,
-- então a nota corrigida é um fato novo.
create or replace view public.crm_evento_nps as
select n.cliente_id, n.id as nps_id, v.id as contato_id, v.responsavel_id, v.score,
       n.turma_id, n.contrato_id, n.nota, n.respondido_em
  from public.crm_nps n
  join public.contatos v on v.id = public.crm_contato_vivo(n.contato_id)
 where v.anonimizado_em is null;

-- Aluno parado: matrícula ativa em turma EM ANDAMENTO, contada desde a última
-- atividade conhecida (presença, progresso, início da turma ou a própria
-- matrícula, o que for mais recente). Sem presença nem progresso registrados,
-- "parado" quer dizer só "tantos dias desde a matrícula ou do início".
create or replace view public.crm_evento_aluno_parado as
select m.cliente_id, m.id as matricula_id, v.id as contato_id, v.responsavel_id, v.score,
       m.turma_id, t.produto_id, t.nome as turma, a.ultima_atividade,
       floor(extract(epoch from (now() - a.ultima_atividade)) / 86400)::integer as dias_parado
  from public.crm_matriculas m
  join public.crm_turmas t on t.id = m.turma_id and t.status = 'em_andamento'
  join public.contatos v on v.id = public.crm_contato_vivo(m.contato_id)
 cross join lateral (
   select greatest(
            m.criado_em,
            t.inicio::timestamptz,
            (select max(p.registrado_em) from public.crm_presencas p
              where p.matricula_id = m.id and p.presente),
            (select pr.atualizado_em from public.crm_progresso pr
              where pr.matricula_id = m.id)) as ultima_atividade) a
 where m.status = 'ativa' and v.anonimizado_em is null;

-- Contrato ativo com data de fim. Quem recebe o aviso é o titular; contrato de
-- empresa vai para o contato vigente dela, o decisor primeiro.
create or replace view public.crm_evento_contrato_vencendo as
select ct.cliente_id, ct.id as contrato_id, v.id as contato_id, v.responsavel_id, v.score,
       ct.produto_id, ct.fim, (ct.fim - current_date) as dias_para_fim
  from public.crm_contratos ct
  cross join lateral (
    select coalesce(ct.contato_id,
                    (select ce.contato_id from public.crm_contato_empresa ce
                      where ce.empresa_id = ct.empresa_id and ce.ate is null
                      order by (ce.papel = 'decisor') desc, ce.desde nulls last, ce.contato_id
                      limit 1)) as cid) x
  join public.contatos v on v.id = public.crm_contato_vivo(x.cid)
 where ct.status = 'ativo' and ct.fim is not null and v.anonimizado_em is null;

-- ---------------------------------------------------------------------------
-- 13. Linha do tempo do contato
-- ---------------------------------------------------------------------------
--
-- Tudo o que aconteceu com a pessoa, do mais novo para o mais antigo, num fluxo
-- só: notas, mudanças de negócio, papéis, consentimentos, pedidos, pagamentos,
-- matrículas, NPS, tarefas, indicações e disparos.
--
-- É função (e não visão) porque a pessoa pode ter várias fichas juntadas numa:
-- a função resolve a ficha que vale, soma as que foram mescladas nela e filtra
-- cada tabela pelo índice, em vez de calcular a ficha viva linha a linha.
-- As mensagens e os atendimentos do WhatsApp não entram aqui: `conversas` só
-- liga à pessoa pelo telefone (sem coluna normalizada), então a API os junta.
--
-- Texto livre de ficha anonimizada já foi apagado pela anonimização.
--
-- A paginação é por instante e INCLUSIVA: `p_antes` devolve o que veio até
-- ele, inclusive, e quem chama descarta o que já mostrou. É de propósito: uma
-- venda grava pedido, pagamento e matrícula na mesma transação, com o mesmo
-- instante, e um corte estrito perderia o que sobrasse desse grupo no fim da
-- página. (Só não avança se o grupo for do tamanho da página ou maior; por isso
-- a API nunca pede menos de 20.)
create or replace function public.contato_linha_do_tempo(
  p_cliente uuid, p_contato uuid, p_antes timestamptz default null,
  p_limite integer default 50, p_tipos text[] default null)
returns table (quando timestamptz, tipo text, titulo text, detalhe jsonb, autor text, ref_id text)
language sql stable
set search_path = public, extensions
as $$
  with recursive vivo as (
    select public.crm_contato_vivo(c.id) as id
      from public.contatos c where c.id = p_contato and c.cliente_id = p_cliente
  ),
  arvore as (
    select c.id from public.contatos c join vivo v on v.id = c.id where c.cliente_id = p_cliente
    union
    select c.id from public.contatos c join arvore a on c.mesclado_em_id = a.id where c.cliente_id = p_cliente
  ),
  negocios as (
    select g.id, g.titulo from public.crm_negocios g
     where g.cliente_id = p_cliente and g.contato_id in (select id from arvore)
  ),
  eventos as (
    select n.criado_em as quando, 'nota'::text as tipo, 'Nota'::text as titulo,
           jsonb_build_object('texto', n.texto, 'negocio_id', n.negocio_id) as detalhe,
           n.autor, n.id::text as ref_id
      from public.crm_notas n
     where n.cliente_id = p_cliente
       and (n.contato_id in (select id from arvore) or n.negocio_id in (select id from negocios))
    union all
    select h.criado_em, 'negocio', h.tipo,
           coalesce(h.detalhe, '{}'::jsonb) || jsonb_build_object('negocio', g.titulo, 'negocio_id', g.id),
           h.quem, h.id::text
      from public.crm_historico h join negocios g on g.id = h.negocio_id
     where h.cliente_id = p_cliente
       and h.tipo <> 'tarefa'            -- a tarefa já aparece pela própria tarefa
    union all
    select j.ocorreu_em, 'papel', j.etapa, jsonb_build_object('motivo', j.motivo), null, j.id::text
      from public.crm_jornada j
     where j.cliente_id = p_cliente and j.contato_id in (select id from arvore)
    union all
    select c.registrado_em, 'consentimento', c.finalidade,
           jsonb_build_object('concedido', c.concedido, 'base_legal', c.base_legal, 'fonte', c.fonte),
           c.registrado_por, c.id::text
      from public.crm_consentimentos c
     where c.cliente_id = p_cliente and c.contato_id in (select id from arvore)
    union all
    select p.criado_em, 'pedido', p.status,
           jsonb_build_object('total', p.total, 'plataforma', p.plataforma, 'negocio_id', p.negocio_id),
           null, p.id::text
      from public.crm_pedidos p
     where p.cliente_id = p_cliente and p.contato_id in (select id from arvore)
    union all
    select g.pago_em, 'pagamento', g.tipo,
           jsonb_build_object('valor', g.valor, 'taxa', g.taxa, 'metodo', g.metodo, 'parcela', g.parcela,
                              'total_parcelas', g.total_parcelas, 'pedido_id', g.pedido_id),
           null, g.id::text
      from public.crm_pagamentos g join public.crm_pedidos p on p.id = g.pedido_id and p.cliente_id = g.cliente_id
     where g.cliente_id = p_cliente and p.contato_id in (select id from arvore)
    union all
    select m.criado_em, 'matricula', coalesce(t.nome, 'Turma'),
           jsonb_build_object('status', m.status, 'turma_id', m.turma_id), null, m.id::text
      from public.crm_matriculas m left join public.crm_turmas t on t.id = m.turma_id and t.cliente_id = m.cliente_id
     where m.cliente_id = p_cliente and m.contato_id in (select id from arvore)
    union all
    select m.concluida_em, 'matricula_concluida', coalesce(t.nome, 'Turma'),
           jsonb_build_object('turma_id', m.turma_id), null, m.id::text || ':fim'
      from public.crm_matriculas m left join public.crm_turmas t on t.id = m.turma_id and t.cliente_id = m.cliente_id
     where m.cliente_id = p_cliente and m.contato_id in (select id from arvore) and m.concluida_em is not null
    union all
    select n.respondido_em, 'nps', 'Nota ' || n.nota,
           jsonb_build_object('nota', n.nota, 'comentario', n.comentario, 'turma', t.nome), null, n.id::text
      from public.crm_nps n left join public.crm_turmas t on t.id = n.turma_id and t.cliente_id = n.cliente_id
     where n.cliente_id = p_cliente and n.contato_id in (select id from arvore)
    union all
    select k.criado_em, 'tarefa', k.titulo,
           jsonb_build_object('tipo', k.tipo, 'vence_em', k.vence_em, 'concluida_em', k.concluida_em,
                              'negocio_id', k.negocio_id),
           k.criado_por, k.id::text
      from public.crm_tarefas k
     where k.cliente_id = p_cliente
       and (k.contato_id in (select id from arvore) or k.negocio_id in (select id from negocios))
    union all
    select k.concluida_em, 'tarefa_concluida', k.titulo, jsonb_build_object('tipo', k.tipo),
           k.concluida_por, k.id::text || ':fim'
      from public.crm_tarefas k
     where k.cliente_id = p_cliente and k.concluida_em is not null
       and (k.contato_id in (select id from arvore) or k.negocio_id in (select id from negocios))
    union all
    select i.criado_em, 'indicacao',
           case when i.indicador_id in (select id from arvore) then 'Indicou' else 'Foi indicada' end,
           jsonb_build_object('status', i.status,
                              'outra_pessoa', o.nome,
                              'outra_pessoa_id', o.id),
           null, i.id::text
      from public.crm_indicacoes i
      join public.contatos o on o.cliente_id = i.cliente_id and o.id =
           case when i.indicador_id in (select id from arvore) then i.indicado_id else i.indicador_id end
     where i.cliente_id = p_cliente
       and (i.indicador_id in (select id from arvore) or i.indicado_id in (select id from arvore))
    union all
    select e.enviado_em, 'disparo', d.nome, jsonb_build_object('estado', e.estado, 'motivo', e.motivo),
           null, e.id::text
      from public.disparo_envios e join public.disparos d on d.id = e.disparo_id and d.cliente_id = p_cliente
     where e.contato_id in (select id from arvore) and e.enviado_em is not null
  )
  select e.quando, e.tipo, e.titulo, e.detalhe, e.autor, e.ref_id
    from eventos e
   where e.quando is not null
     and (p_antes is null or e.quando <= p_antes)
     and (p_tipos is null or e.tipo = any (p_tipos))
   order by e.quando desc, e.tipo, e.ref_id
   limit least(greatest(coalesce(p_limite, 50), 1), 200)
$$;
