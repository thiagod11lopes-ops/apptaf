-- =============================================================================
-- TAF — Corrige: "new row violates row-level security policy for table team_e2e_meta"
-- Cole no SQL Editor do Supabase e clique em Run. Depois faça logout/login no app.
-- =============================================================================
-- Causa comum: schema "chefe canônico" redefine is_boss() exigindo também
-- is_canonical_boss(). Se app_config.canonical_boss_email estiver placeholder
-- ou diferente do e-mail de login, o INSERT da chave E2E no login falha.
-- =============================================================================

-- 1) Dono do banco = auth.uid() = owner (sem amarrar ao e-mail canônico)
create or replace function public.is_boss(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and auth.uid() = owner;
$$;

create or replace function public.is_active_member_of(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    exists (
      select 1 from public.member_uid_lookup m
      where m.member_uid = auth.uid()
        and m.boss_uid = owner
        and m.ativo is distinct from false
    )
    or exists (
      select 1 from public.member_lookup m
      where m.email_key = lower(coalesce(auth.jwt() ->> 'email', ''))
        and m.boss_uid = owner
        and m.ativo = true
    )
  );
$$;

create or replace function public.can_access_owner(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_boss(owner) or public.is_active_member_of(owner);
$$;

grant execute on function public.is_boss(uuid) to authenticated, anon;
grant execute on function public.is_active_member_of(uuid) to authenticated, anon;
grant execute on function public.can_access_owner(uuid) to authenticated, anon;

-- 2) Tabela + grants
create table if not exists public.team_e2e_meta (
  owner_uid uuid primary key,
  salt_b64 text not null,
  wrapped_key_b64 text not null,
  key_version int not null default 1,
  updated_at timestamptz default now()
);

alter table public.team_e2e_meta enable row level security;
grant select, insert, update on public.team_e2e_meta to authenticated;

-- 3) Policies: chefe grava a própria linha; chefe e membros leem
drop policy if exists team_e2e_meta_select on public.team_e2e_meta;
create policy team_e2e_meta_select on public.team_e2e_meta
  for select to authenticated
  using (public.can_access_owner(owner_uid));

drop policy if exists team_e2e_meta_insert on public.team_e2e_meta;
create policy team_e2e_meta_insert on public.team_e2e_meta
  for insert to authenticated
  with check (public.is_boss(owner_uid));

drop policy if exists team_e2e_meta_update on public.team_e2e_meta;
create policy team_e2e_meta_update on public.team_e2e_meta
  for update to authenticated
  using (public.is_boss(owner_uid))
  with check (public.is_boss(owner_uid));

-- 4) Opcional: alinhar e-mail do chefe canônico (descomente e troque o e-mail)
-- update public.app_config
-- set value = 'seu.email@marinha.mil.br', updated_at = now()
-- where key = 'canonical_boss_email';

notify pgrst, 'reload schema';
notify pgrst, 'reload config';

-- Diagnóstico rápido (rode logado? use SQL Editor como postgres — mostra config)
select
  key,
  value,
  updated_at
from public.app_config
where key = 'canonical_boss_email';
