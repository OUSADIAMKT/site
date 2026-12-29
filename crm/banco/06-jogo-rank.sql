-- 06 · Rank dos jogos do site (/jogos)
--
-- Separado do resto do CRM de propósito: sem `cliente_id`, sem ligação com
-- contato. Guarda só o que aparece na lista (nome ou apelido, cidade e pontos)
-- e uma chave sorteada no celular, que serve para a pessoa melhorar ou apagar a
-- própria linha. Nada de telefone, e-mail ou IP: tem criança jogando.
--
-- Pode rodar de novo. As permissões vêm junto: não precisa repetir o 03.
-- Tirar alguém da lista:
--   delete from jogo_rank where nome = 'Fulano' and cidade = 'Altamira';

set search_path = public, extensions;

create table if not exists public.jogo_rank (
  jogo          text not null check (jogo ~ '^[a-z0-9-]{1,24}$'),
  chave         text not null check (chave ~ '^[a-z0-9]{16,40}$'),
  nome          text not null check (char_length(nome) between 2 and 16),
  cidade        text not null check (char_length(cidade) between 2 and 40),
  pontos        integer not null check (pontos between 1 and 5000),
  atingido_em   timestamptz not null default now(),
  primary key (jogo, chave)
);
create index if not exists jogo_rank_ordem on public.jogo_rank (jogo, pontos desc, atingido_em);
alter table public.jogo_rank enable row level security;

-- A lista e, se vier a chave, a posição de quem pergunta. A chave nunca sai.
create or replace function public.jogo_rank_lista(p_jogo text, p_chave text default null, p_limite int default 50)
returns jsonb language sql stable set search_path = public as $$
  with r as (
    select row_number() over (order by pontos desc, atingido_em, chave) as pos, nome, cidade, pontos, chave = p_chave as eu
    from jogo_rank where jogo = p_jogo
  )
  select jsonb_build_object(
    'total', (select count(*) from r),
    'lista', coalesce((select jsonb_agg(jsonb_build_object('pos', pos, 'nome', nome, 'cidade', cidade, 'pontos', pontos, 'eu', coalesce(eu, false)) order by pos)
                       from r where pos <= least(greatest(p_limite, 1), 100)), '[]'::jsonb),
    'eu', (select jsonb_build_object('pos', pos, 'nome', nome, 'cidade', cidade, 'pontos', pontos) from r where eu)
  )
$$;

-- Uma linha por jogador: só troca os pontos quando melhora.
create or replace function public.jogo_rank_salvar(p_jogo text, p_chave text, p_nome text, p_cidade text, p_pontos int)
returns jsonb language plpgsql set search_path = public as $$
begin
  insert into jogo_rank as j (jogo, chave, nome, cidade, pontos)
  values (p_jogo, p_chave, p_nome, p_cidade, p_pontos)
  on conflict (jogo, chave) do update set
    nome = excluded.nome,
    cidade = excluded.cidade,
    atingido_em = case when excluded.pontos > j.pontos then now() else j.atingido_em end,
    pontos = greatest(j.pontos, excluded.pontos);
  return jogo_rank_lista(p_jogo, p_chave, 50);
end $$;

-- Cidade contra cidade: soma dos 5 melhores de cada uma, para cidade grande não
-- ganhar só por ter mais gente.
create or replace function public.jogo_rank_cidades(p_jogo text)
returns jsonb language sql stable set search_path = public as $$
  with r as (
    select cidade, pontos, row_number() over (partition by cidade order by pontos desc, atingido_em) as n
    from jogo_rank where jogo = p_jogo
  ), c as (
    select cidade, sum(pontos) filter (where n <= 5) as pontos, count(*) as gente from r group by cidade
  ), o as (
    select row_number() over (order by pontos desc, cidade) as pos, cidade, pontos, gente from c
  )
  select coalesce(jsonb_agg(jsonb_build_object('pos', pos, 'cidade', cidade, 'pontos', pontos, 'gente', gente) order by pos), '[]'::jsonb)
  from o where pos <= 30
$$;

grant all on public.jogo_rank to service_role;
revoke all on public.jogo_rank from anon, authenticated;
revoke execute on function public.jogo_rank_lista(text, text, int), public.jogo_rank_salvar(text, text, text, text, int), public.jogo_rank_cidades(text) from public, anon, authenticated;
grant execute on function public.jogo_rank_lista(text, text, int), public.jogo_rank_salvar(text, text, text, text, int), public.jogo_rank_cidades(text) to service_role;

select pg_notify('pgrst', 'reload schema');
