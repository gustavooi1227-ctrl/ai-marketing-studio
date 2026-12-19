-- AI Marketing Studio: esquema inicial (Supabase / PostgreSQL).
-- Regras: cada usuário só enxerga os próprios dados (RLS); cliente nunca acessa funções
-- administrativas; créditos, pagamentos e fila só são alterados pelo backend (service_role).
-- Não destrutivo: só cria objetos.


-- ───────────── Perfis e papéis ─────────────
create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  papel text not null default 'cliente' check (papel in ('cliente', 'admin')),
  plano_id text,
  criado_em timestamptz not null default now()
);

create or replace function public.e_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and papel = 'admin');
$$;

-- Cria o perfil quando a conta nasce (sempre como cliente).
create or replace function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome) values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', ''));
  return new;
end $$;
create trigger ao_criar_usuario after insert on auth.users for each row execute function public.criar_perfil();

-- ───────────── Planos (configuráveis no admin) ─────────────
create table public.planos (
  id text primary key,
  nome text not null,
  preco_mensal_centavos integer not null check (preco_mensal_centavos >= 0),
  creditos_mensais integer check (creditos_mensais >= 0), -- null = ainda não calibrado
  ativo boolean not null default false,
  atualizado_em timestamptz not null default now()
);
insert into public.planos (id, nome, preco_mensal_centavos) values
  ('starter', 'Starter', 2990), ('pro', 'Pro', 5990), ('premium', 'Premium', 9990);
alter table public.perfis add constraint perfis_plano_fk foreign key (plano_id) references public.planos (id);

-- ───────────── Conteúdo do usuário ─────────────
create table public.produtos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (length(nome) between 1 and 200),
  descricao text not null default '', preco text not null default '', publico text not null default '',
  foto_caminho text, -- caminho no bucket privado "midia"
  criado_em timestamptz not null default now()
);
create table public.personagens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (length(nome) between 1 and 120),
  dados jsonb not null default '{}', foto_caminho text,
  criado_em timestamptz not null default now()
);
create table public.roteiros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  estilo_id text not null, titulo text not null, conteudo jsonb not null,
  produto_id uuid references public.produtos (id) on delete set null,
  personagem_id uuid references public.personagens (id) on delete set null,
  criado_em timestamptz not null default now()
);
create table public.favoritos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  estilo_id text not null,
  primary key (user_id, estilo_id)
);

-- ───────────── Carteira de créditos (livro-razão, só inserções) ─────────────
create table public.creditos_lancamentos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('credito', 'debito', 'estorno')),
  quantidade integer not null check (quantidade > 0),
  motivo text not null,
  referencia text,                         -- ex.: id da tarefa ou do pagamento
  chave_idempotencia text not null unique, -- repetir a mesma operação não duplica
  criado_em timestamptz not null default now()
);
create index on public.creditos_lancamentos (user_id, criado_em desc);

create or replace view public.saldos with (security_invoker = true) as
  select user_id,
         coalesce(sum(case when tipo = 'debito' then -quantidade else quantidade end), 0)::integer as saldo
  from public.creditos_lancamentos group by user_id;

create or replace function public.saldo_de(p_user uuid) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(case when tipo = 'debito' then -quantidade else quantidade end), 0)::integer
  from public.creditos_lancamentos where user_id = p_user;
$$;

-- Lança créditos/débitos/estornos de forma atômica e idempotente. Só o backend chama.
create or replace function public.lancar_creditos(
  p_user uuid, p_tipo text, p_quantidade integer, p_motivo text, p_chave text, p_referencia text default null
) returns table (lancamento_id bigint, saldo integer, repetido boolean)
language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_saldo integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text)); -- serializa por usuário
  select id into v_id from creditos_lancamentos where chave_idempotencia = p_chave;
  if v_id is not null then
    return query select v_id, saldo_de(p_user), true; return;
  end if;
  if p_tipo = 'debito' and saldo_de(p_user) < p_quantidade then
    raise exception 'saldo_insuficiente' using errcode = 'P0001';
  end if;
  insert into creditos_lancamentos (user_id, tipo, quantidade, motivo, chave_idempotencia, referencia)
  values (p_user, p_tipo, p_quantidade, p_motivo, p_chave, p_referencia) returning id into v_id;
  return query select v_id, saldo_de(p_user), false;
end $$;

-- ───────────── Fila de tarefas ─────────────
create table public.tarefas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('roteiro_ia', 'imagem_ia', 'video_ia', 'render_ffmpeg', 'narracao', 'transcricao')),
  status text not null default 'aguardando_confirmacao'
    check (status in ('aguardando_confirmacao', 'na_fila', 'processando', 'concluida', 'falhou', 'cancelada')),
  custo_estimado_creditos integer not null default 0 check (custo_estimado_creditos >= 0),
  entrada jsonb not null default '{}',
  resultado jsonb,
  erro text,
  executor text,           -- 'workers_ai', 'agente_local', ...
  tentativas integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on public.tarefas (status, criado_em) where status = 'na_fila';
create index on public.tarefas (user_id, criado_em desc);

-- Preço de cada tipo de tarefa em créditos (editável no admin). Tipo inativo não pode ser pedido.
create table public.precos_tarefas (
  tipo text primary key,
  creditos integer not null check (creditos >= 0),
  ativo boolean not null default false,
  observacao text not null default ''
);
insert into public.precos_tarefas (tipo, creditos, ativo, observacao) values
  ('roteiro_ia', 1, true, 'valor inicial, a calibrar'),
  ('imagem_ia', 2, true, 'valor inicial, a calibrar'),
  ('narracao', 1, true, 'valor inicial, a calibrar'),
  ('transcricao', 1, true, 'valor inicial, a calibrar'),
  ('render_ffmpeg', 1, true, 'valor inicial, a calibrar'),
  ('video_ia', 0, false, 'IA de vídeo paga desligada até haver receita');

-- Cria o pedido com o preço do servidor. Nada é cobrado aqui: o usuário ainda precisa confirmar.
create or replace function public.criar_tarefa(p_user uuid, p_tipo text, p_entrada jsonb)
returns table (tarefa_id uuid, custo integer)
language plpgsql security definer set search_path = public as $$
declare v_preco precos_tarefas; v_id uuid;
begin
  select * into v_preco from precos_tarefas where tipo = p_tipo;
  if not found then raise exception 'tipo_invalido' using errcode = 'P0001'; end if;
  if not v_preco.ativo then raise exception 'tipo_desativado' using errcode = 'P0001'; end if;
  insert into tarefas (user_id, tipo, custo_estimado_creditos, entrada)
  values (p_user, p_tipo, v_preco.creditos, coalesce(p_entrada, '{}')) returning id into v_id;
  return query select v_id, v_preco.creditos;
end $$;

-- Confirmação explícita: confere o valor que o usuário viu, debita (idempotente) e põe na fila.
create or replace function public.confirmar_tarefa(p_user uuid, p_id uuid, p_custo_aceito integer)
returns table (status text, saldo integer)
language plpgsql security definer set search_path = public as $$
declare v tarefas;
begin
  select * into v from tarefas where id = p_id and user_id = p_user for update;
  if not found then raise exception 'tarefa_nao_encontrada' using errcode = 'P0001'; end if;
  if v.status = 'na_fila' then return query select v.status, saldo_de(p_user); return; end if; -- repetição
  if v.status <> 'aguardando_confirmacao' then raise exception 'tarefa_nao_confirmavel' using errcode = 'P0001'; end if;
  if v.custo_estimado_creditos <> p_custo_aceito then raise exception 'custo_divergente' using errcode = 'P0001'; end if;
  if v.custo_estimado_creditos > 0 then
    perform lancar_creditos(p_user, 'debito', v.custo_estimado_creditos, 'tarefa ' || v.tipo, 'tarefa:' || p_id, p_id::text);
  end if;
  update tarefas set status = 'na_fila', atualizado_em = now() where id = p_id;
  return query select 'na_fila'::text, saldo_de(p_user);
end $$;

-- Estorna o débito de uma tarefa, uma única vez.
create or replace function public.estornar_tarefa(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v tarefas;
begin
  select * into v from tarefas where id = p_id;
  if exists (select 1 from creditos_lancamentos where chave_idempotencia = 'tarefa:' || p_id) then
    perform lancar_creditos(v.user_id, 'estorno', v.custo_estimado_creditos, 'estorno tarefa ' || v.tipo, 'estorno:tarefa:' || p_id, p_id::text);
  end if;
end $$;

-- O dono cancela enquanto a tarefa não começou; se já tinha sido cobrada, recebe o estorno.
create or replace function public.cancelar_tarefa(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update tarefas set status = 'cancelada', atualizado_em = now()
  where id = p_id and user_id = auth.uid() and status in ('aguardando_confirmacao', 'na_fila');
  if not found then return false; end if;
  perform estornar_tarefa(p_id);
  return true;
end $$;

-- Executores (Workers AI, agente local) pegam a próxima tarefa sem disputa.
create or replace function public.pegar_proxima_tarefa(p_executor text, p_tipos text[])
returns setof tarefas
language plpgsql security definer set search_path = public as $$
begin
  return query
  update tarefas t set status = 'processando', executor = p_executor, tentativas = t.tentativas + 1, atualizado_em = now()
  where t.id = (select id from tarefas where status = 'na_fila' and tipo = any (p_tipos)
                order by criado_em for update skip locked limit 1)
  returning t.*;
end $$;

-- Conclui a tarefa. Falha devolve os créditos automaticamente.
create or replace function public.concluir_tarefa(p_id uuid, p_ok boolean, p_resultado jsonb, p_erro text)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update tarefas set status = case when p_ok then 'concluida' else 'falhou' end,
         resultado = case when p_ok then p_resultado end, erro = case when p_ok then null else left(p_erro, 2000) end,
         atualizado_em = now()
  where id = p_id and status = 'processando';
  if not found then return false; end if;
  if not p_ok then perform estornar_tarefa(p_id); end if;
  return true;
end $$;

-- ───────────── Pagamentos e webhooks ─────────────
create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete restrict,
  provedor text not null check (provedor in ('mercadopago')),
  id_externo text not null,
  plano_id text references public.planos (id),
  status text not null,
  valor_centavos integer not null check (valor_centavos >= 0),
  ambiente text not null check (ambiente in ('sandbox', 'producao')),
  criado_em timestamptz not null default now(),
  unique (provedor, id_externo)
);
create table public.webhook_eventos (
  provedor text not null,
  id_evento text not null,
  recebido_em timestamptz not null default now(),
  processado boolean not null default false,
  primary key (provedor, id_evento)
);

-- ───────────── Auditoria ─────────────
create table public.auditoria (
  id bigint generated always as identity primary key,
  ator uuid, acao text not null, alvo text, detalhes jsonb not null default '{}',
  criado_em timestamptz not null default now()
);

-- ───────────── RLS ─────────────
alter table public.perfis enable row level security;
alter table public.planos enable row level security;
alter table public.produtos enable row level security;
alter table public.personagens enable row level security;
alter table public.roteiros enable row level security;
alter table public.favoritos enable row level security;
alter table public.creditos_lancamentos enable row level security;
alter table public.tarefas enable row level security;
alter table public.pagamentos enable row level security;
alter table public.webhook_eventos enable row level security;
alter table public.auditoria enable row level security;
alter table public.precos_tarefas enable row level security;

create policy perfil_ler on public.perfis for select to authenticated using (id = auth.uid() or public.e_admin());
create policy perfil_editar_nome on public.perfis for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- o cliente só pode mudar o próprio nome: papel e plano ficam fora do alcance dele
revoke update on public.perfis from authenticated;
grant update (nome) on public.perfis to authenticated;

create policy planos_ler on public.planos for select to anon, authenticated using (true);
create policy planos_admin on public.planos for all to authenticated using (public.e_admin()) with check (public.e_admin());

create policy produtos_dono on public.produtos for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy personagens_dono on public.personagens for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy roteiros_dono on public.roteiros for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy favoritos_dono on public.favoritos for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- créditos e pagamentos: leitura dos próprios; escrita só pelo backend
create policy creditos_ler on public.creditos_lancamentos for select to authenticated using (user_id = auth.uid() or public.e_admin());
create policy pagamentos_ler on public.pagamentos for select to authenticated using (user_id = auth.uid() or public.e_admin());

-- fila: o usuário só lê as suas; criar, confirmar e concluir passam pelas funções do backend
create policy tarefas_ler on public.tarefas for select to authenticated using (user_id = auth.uid() or public.e_admin());

create policy precos_ler on public.precos_tarefas for select to anon, authenticated using (true);
create policy precos_admin on public.precos_tarefas for all to authenticated using (public.e_admin()) with check (public.e_admin());
create policy auditoria_admin on public.auditoria for select to authenticated using (public.e_admin());
-- webhook_eventos: sem política = nenhum acesso de cliente

-- funções sensíveis: só o backend (service_role)
do $$
declare f text;
begin
  foreach f in array array[
    'lancar_creditos(uuid, text, integer, text, text, text)', 'saldo_de(uuid)',
    'criar_tarefa(uuid, text, jsonb)', 'confirmar_tarefa(uuid, uuid, integer)', 'estornar_tarefa(uuid)',
    'pegar_proxima_tarefa(text, text[])', 'concluir_tarefa(uuid, boolean, jsonb, text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
revoke execute on function public.cancelar_tarefa(uuid) from public, anon;
grant execute on function public.cancelar_tarefa(uuid) to authenticated;
