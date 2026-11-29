-- =============================================================================
-- TAF App — Excluir conta Auth + banco (BNC) do próprio chefe
-- Cole no SQL Editor do Supabase → Run.
--
-- Usado por Conta → Excluir conta e banco.
-- Membros autorizados NÃO podem chamar (não apagam o banco do chefe).
-- =============================================================================

create or replace function public.delete_own_account_and_bank()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  bank_code text;
  tbl text;
  owner_tables text[] := array[
    'cadastro_rubricas',
    'sessao_rubricas',
    'aplicador_senhas',
    'pre_cadastros',
    'restritos',
    'fatores_risco',
    'cadastros',
    'sessoes',
    'aplicadores',
    'authorized_emails',
    'team_e2e_member_wraps',
    'team_e2e_meta',
    'team_wipe',
    'database_registry'
  ];
begin
  if uid is null then
    raise exception 'não autenticado';
  end if;

  -- Bloqueia membro autorizado: só o dono do banco (auth.uid = owner) exclui.
  if exists (
    select 1
    from public.member_lookup m
    where m.member_uid = uid
      and m.boss_uid is distinct from uid
      and coalesce(m.ativo, true)
  ) and not exists (
    select 1 from public.database_registry d where d.owner_uid = uid
  ) and not exists (
    select 1 from public.team_e2e_meta t where t.owner_uid = uid
  ) then
    raise exception 'Membros autorizados não podem excluir o banco do chefe.';
  end if;

  select r.bank_code into bank_code
  from public.database_registry r
  where r.owner_uid = uid;

  foreach tbl in array owner_tables loop
    if to_regclass('public.' || tbl) is not null then
      execute format('delete from public.%I where owner_uid = $1', tbl) using uid;
    end if;
  end loop;

  -- Lookups do chefe (membros apontando para este banco)
  if to_regclass('public.member_lookup') is not null then
    delete from public.member_lookup where boss_uid = uid;
  end if;
  if to_regclass('public.member_uid_lookup') is not null then
    execute 'delete from public.member_uid_lookup where boss_uid = $1' using uid;
  end if;

  delete from auth.users where id = uid;

  return jsonb_build_object(
    'ok', true,
    'bank_code', bank_code,
    'owner_uid', uid
  );
end;
$$;

revoke all on function public.delete_own_account_and_bank() from public;
grant execute on function public.delete_own_account_and_bank() to authenticated;
