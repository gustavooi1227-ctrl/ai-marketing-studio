-- Pedidos de reembolso de tarefas concluídas que saíram erradas.
-- O cliente descreve onde está o erro (até 100 caracteres); um administrador analisa.
-- Aprovado: os créditos da tarefa voltam para a carteira (uma única vez, mesma chave do estorno automático).

create table public.reembolsos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tarefa_id uuid not null unique references public.tarefas (id) on delete cascade, -- um pedido por tarefa
  motivo text not null check (char_length(motivo) between 10 and 100),
  creditos integer not null check (creditos > 0),
  status text not null default 'em_analise' check (status in ('em_analise', 'aprovado', 'recusado')),
  resposta text check (resposta is null or char_length(resposta) <= 300),
  criado_em timestamptz not null default now(),
  decidido_em timestamptz,
  decidido_por uuid references auth.users (id)
);
create index on public.reembolsos (status, criado_em) where status = 'em_analise';
create index on public.reembolsos (user_id, criado_em desc);

-- Prazo para pedir, contado da conclusão da tarefa.
create or replace function public.prazo_reembolso() returns interval language sql immutable as $$ select interval '7 days' $$;

create or replace function public.solicitar_reembolso(p_user uuid, p_tarefa uuid, p_motivo text)
returns table (reembolso_id uuid, creditos integer)
language plpgsql security definer set search_path = public as $$
declare v tarefas; v_motivo text := btrim(coalesce(p_motivo, '')); v_id uuid;
begin
  if char_length(v_motivo) < 10 then raise exception 'motivo_curto' using errcode = 'P0001'; end if;
  if char_length(v_motivo) > 100 then raise exception 'motivo_longo' using errcode = 'P0001'; end if;
  select * into v from tarefas where id = p_tarefa and user_id = p_user for update;
  if not found then raise exception 'tarefa_nao_encontrada' using errcode = 'P0001'; end if;
  if v.status <> 'concluida' then raise exception 'tarefa_nao_reembolsavel' using errcode = 'P0001'; end if;
  if v.atualizado_em < now() - prazo_reembolso() then raise exception 'prazo_encerrado' using errcode = 'P0001'; end if;
  -- só o que foi cobrado e ainda não devolvido
  if v.custo_estimado_creditos <= 0
     or not exists (select 1 from creditos_lancamentos where chave_idempotencia = 'tarefa:' || p_tarefa)
     or exists (select 1 from creditos_lancamentos where chave_idempotencia = 'estorno:tarefa:' || p_tarefa) then
    raise exception 'nada_a_reembolsar' using errcode = 'P0001';
  end if;
  if exists (select 1 from reembolsos where tarefa_id = p_tarefa) then
    raise exception 'reembolso_ja_solicitado' using errcode = 'P0001';
  end if;
  insert into reembolsos (user_id, tarefa_id, motivo, creditos)
  values (p_user, p_tarefa, v_motivo, v.custo_estimado_creditos) returning id into v_id;
  insert into auditoria (ator, acao, alvo, detalhes)
  values (p_user, 'reembolso_solicitado', v_id::text, jsonb_build_object('tarefa', p_tarefa, 'creditos', v.custo_estimado_creditos));
  return query select v_id, v.custo_estimado_creditos;
end $$;

-- Decisão do administrador. Aprovar devolve os créditos; decidir de novo não muda nada.
create or replace function public.decidir_reembolso(p_admin uuid, p_id uuid, p_aprovar boolean, p_resposta text)
returns table (status text, saldo integer)
language plpgsql security definer set search_path = public as $$
declare r reembolsos;
begin
  if not exists (select 1 from perfis where id = p_admin and papel = 'admin') then
    raise exception 'sem_permissao' using errcode = 'P0001';
  end if;
  select * into r from reembolsos where id = p_id for update;
  if not found then raise exception 'reembolso_nao_encontrado' using errcode = 'P0001'; end if;
  if r.status <> 'em_analise' then raise exception 'reembolso_ja_decidido' using errcode = 'P0001'; end if;
  if not p_aprovar and char_length(btrim(coalesce(p_resposta, ''))) < 5 then
    raise exception 'explique_a_recusa' using errcode = 'P0001'; -- o cliente sempre sabe o porquê
  end if;
  update reembolsos set status = case when p_aprovar then 'aprovado' else 'recusado' end,
         resposta = nullif(btrim(left(coalesce(p_resposta, ''), 300)), ''), decidido_em = now(), decidido_por = p_admin
  where id = p_id;
  if p_aprovar then
    perform lancar_creditos(r.user_id, 'estorno', r.creditos, 'reembolso aprovado', 'estorno:tarefa:' || r.tarefa_id, r.tarefa_id::text);
  end if;
  insert into auditoria (ator, acao, alvo, detalhes)
  values (p_admin, case when p_aprovar then 'reembolso_aprovado' else 'reembolso_recusado' end, p_id::text,
          jsonb_build_object('tarefa', r.tarefa_id, 'creditos', r.creditos));
  return query select (case when p_aprovar then 'aprovado' else 'recusado' end)::text, saldo_de(r.user_id);
end $$;

alter table public.reembolsos enable row level security;
create policy reembolsos_ler on public.reembolsos for select to authenticated using (user_id = auth.uid() or public.e_admin());
-- sem políticas de escrita: pedir e decidir passam pelas funções acima, chamadas só pelo backend

revoke execute on function public.solicitar_reembolso(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.decidir_reembolso(uuid, uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.solicitar_reembolso(uuid, uuid, text) to service_role;
grant execute on function public.decidir_reembolso(uuid, uuid, boolean, text) to service_role;
