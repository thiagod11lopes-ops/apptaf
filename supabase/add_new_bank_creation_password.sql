-- Senha de autorização para "Cadastrar novo banco".
-- Alteração apenas pelo desenvolvedor (SQL Editor / service role).
-- Valor inicial: Apoio@23

insert into public.app_config (key, value)
values ('new_bank_creation_password', 'Apoio@23')
on conflict (key) do nothing;

-- Não expor a senha em SELECT público (escrita continua só via SQL Editor).
drop policy if exists app_config_read on public.app_config;
create policy app_config_read on public.app_config
  for select to authenticated, anon
  using (key is distinct from 'new_bank_creation_password');

create or replace function public.verify_new_bank_creation_password(p_password text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expected text;
begin
  select trim(value) into v_expected
  from public.app_config
  where key = 'new_bank_creation_password'
  limit 1;

  if v_expected is null or length(v_expected) = 0 then
    v_expected := 'Apoio@23';
  end if;

  return trim(coalesce(p_password, '')) = v_expected;
end;
$$;

revoke all on function public.verify_new_bank_creation_password(text) from public;
grant execute on function public.verify_new_bank_creation_password(text) to anon, authenticated;
