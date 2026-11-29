import { requireSupabase } from '../../config/supabase';
import { removeAppMeta } from '../../offline-first/db/appMeta';
import { getCachedDataOwnerUid, getCachedLoginUid } from '../firebase/authUid';
import { wipeSystemData } from '../wipeSystemData';
import { readCachedDatabaseBankCode } from './databaseRegistryCloud';

export type DeleteAccountAndBankResult = {
  bankCode: string | null;
};

/**
 * Exclui a conta Auth do chefe, o banco (BNC) na nuvem e os dados locais.
 * Requer RPC `delete_own_account_and_bank` no Supabase.
 */
export async function deleteAccountAndBank(options?: {
  onProgress?: Parameters<typeof wipeSystemData>[0]['onProgress'];
}): Promise<DeleteAccountAndBankResult> {
  const loginUid = (getCachedLoginUid() ?? '').trim();
  const ownerUid = (getCachedDataOwnerUid() ?? '').trim();
  if (!loginUid || !ownerUid) {
    throw new Error('Sessão inválida. Entre novamente e tente excluir a conta.');
  }
  if (loginUid !== ownerUid) {
    throw new Error('Membros autorizados não podem excluir o banco do chefe.');
  }

  const bankCode = readCachedDatabaseBankCode(ownerUid);
  const sb = requireSupabase();

  // 1) Nuvem + Auth: apaga dados do owner, registro BNC e auth.users.
  const { data, error } = await sb.rpc('delete_own_account_and_bank');
  if (error) {
    const msg = error.message || '';
    if (/function .*delete_own_account_and_bank.* does not exist/i.test(msg) || error.code === 'PGRST202') {
      throw new Error(
        'A exclusão de conta ainda não está liberada no servidor. Execute o SQL delete_own_account_and_bank.sql no Supabase e tente de novo.',
      );
    }
    throw new Error(msg || 'Não foi possível excluir a conta e o banco.');
  }

  const rpcBank =
    data && typeof data === 'object' && 'bank_code' in data
      ? typeof (data as { bank_code?: unknown }).bank_code === 'string'
        ? (data as { bank_code: string }).bank_code
        : null
      : null;

  // 2) Limpa aparelho (nuvem/Auth já removidos pela RPC — best-effort).
  try {
    await wipeSystemData({
      uid: ownerUid,
      wipeCloud: false,
      onProgress: options?.onProgress,
    });
  } catch (localErr) {
    console.warn(
      '[deleteAccountAndBank] limpeza local:',
      localErr instanceof Error ? localErr.message : localErr,
    );
  }

  await removeAppMeta(`database:bankCode:${ownerUid}`).catch(() => undefined);

  return {
    bankCode: rpcBank || bankCode,
  };
}
