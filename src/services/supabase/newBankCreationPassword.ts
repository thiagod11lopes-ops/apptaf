import { getSupabase } from '../../config/supabase';

/** Fallback local se a RPC/app_config ainda não existir no projeto Supabase. */
export const DEFAULT_NEW_BANK_CREATION_PASSWORD = 'Apoio@23';

export const NEW_BANK_PASSWORD_WRONG_MESSAGE =
  'Senha de autorização incorreta. Contate o desenvolvedor do sistema.';

/**
 * Valida a senha exigida para "Cadastrar novo banco".
 * Preferência: RPC SECURITY DEFINER (senha só no app_config, sem SELECT público).
 * Fallback: comparação local com o valor padrão (dev ainda não rodou o SQL).
 */
export async function verifyNewBankCreationPassword(password: string): Promise<boolean> {
  const typed = (password || '').trim();
  if (!typed) return false;

  const sb = getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb.rpc('verify_new_bank_creation_password', {
        p_password: typed,
      });
      if (!error) return data === true;
      if (!/could not find|schema cache|404/i.test(error.message)) {
        console.warn('[auth] verify_new_bank_creation_password:', error.message);
      }
    } catch (error) {
      console.warn('[auth] verify_new_bank_creation_password falhou:', error);
    }
  }

  return typed === DEFAULT_NEW_BANK_CREATION_PASSWORD;
}
