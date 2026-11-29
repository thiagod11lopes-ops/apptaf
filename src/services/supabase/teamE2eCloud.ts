import { requireSupabase } from '../../config/supabase';

export type TeamE2eMetaRow = {
  owner_uid: string;
  salt_b64: string;
  wrapped_key_b64: string;
  key_version: number;
};

const TEAM_E2E_META_RLS_HINT =
  'Falha ao gravar a chave de criptografia (RLS em team_e2e_meta). ' +
  'No Supabase SQL Editor, execute supabase/fix_team_e2e_meta_rls.sql e confirme que ' +
  'app_config.canonical_boss_email é o e-mail do chefe. Depois faça logout e entre de novo.';

function mapTeamE2eMetaWriteError(error: { message?: string; code?: string }): Error {
  const message = error.message ?? 'erro desconhecido';
  if (/row-level security|rls|policy/i.test(message)) {
    return new Error(TEAM_E2E_META_RLS_HINT);
  }
  return new Error(message);
}

export async function fetchTeamE2eMeta(ownerUid: string): Promise<TeamE2eMetaRow | null> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('team_e2e_meta')
    .select('owner_uid, salt_b64, wrapped_key_b64, key_version')
    .eq('owner_uid', ownerUid)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as TeamE2eMetaRow | null) ?? null;
}

export async function upsertTeamE2eMeta(
  ownerUid: string,
  saltB64: string,
  wrappedKeyB64: string,
  keyVersion = 1,
): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from('team_e2e_meta').upsert({
    owner_uid: ownerUid,
    salt_b64: saltB64,
    wrapped_key_b64: wrappedKeyB64,
    key_version: keyVersion,
    updated_at: new Date().toISOString(),
  });
  if (error) throw mapTeamE2eMetaWriteError(error);
}

/**
 * Cria meta só se ainda não existir — evita corrida entre aparelhos
 * sobrescrever a DEK do outro com upsert.
 */
export async function insertTeamE2eMetaIfAbsent(
  ownerUid: string,
  saltB64: string,
  wrappedKeyB64: string,
  keyVersion = 1,
): Promise<'created' | 'exists'> {
  const sb = requireSupabase();
  const { error } = await sb.from('team_e2e_meta').insert({
    owner_uid: ownerUid,
    salt_b64: saltB64,
    wrapped_key_b64: wrappedKeyB64,
    key_version: keyVersion,
    updated_at: new Date().toISOString(),
  });
  if (!error) return 'created';
  if (
    error.code === '23505' ||
    /duplicate|unique|already exists/i.test(error.message)
  ) {
    return 'exists';
  }
  throw mapTeamE2eMetaWriteError(error);
}
