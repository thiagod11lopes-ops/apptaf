import {
  resolveMemberAccess,
  registerAuthorizedMemberLogin,
} from './firebase/FirebaseGateway';
import { setAuthUidState } from '../../services/firebase/authUid';
import {
  migrateDeviceDataOnLogin,
  migrateLegacyToDexie,
  prepareFreshOwnBankLocalSession,
} from '../db/migration';
import { migratePreCadastrosFromAppMeta } from '../db/preCadastroLocalDb';
import { applyTeamWipeIfNeeded } from './syncTeamWipe';
import { pullAuthorizedEmailsToLocal } from './syncAuthorizedEmails';
import { isCloudOwnerUid } from '../../utils/cloudOwnerUid';
import { hasPendingCreateOwnBank } from '../auth/databaseTerms';

export type SyncSessionInfo = {
  dataOwnerUid: string;
  isAuthorizedMember: boolean;
  /** True quando este login conclui "Cadastrar novo banco" (local deve nascer vazio). */
  freshOwnBank: boolean;
};

export type ResolveLocalSessionOptions = {
  /** Força sessão de banco novo vazio (cadastro / termos de criação). */
  freshOwnBank?: boolean;
};

/**
 * Resolve chefe/membro, registra acesso na nuvem e prepara IndexedDB local.
 * Deve rodar no login — não apenas ao sincronizar.
 */
export async function resolveLocalSessionAfterLogin(
  loginUid: string,
  email: string | null | undefined,
  options?: ResolveLocalSessionOptions,
): Promise<SyncSessionInfo> {
  const access = await resolveMemberAccess(loginUid, email);
  const dataOwnerUid =
    isCloudOwnerUid(access.dataOwnerUid) ? access.dataOwnerUid : loginUid;
  const isAuthorizedMember =
    access.isAuthorizedMember && isCloudOwnerUid(dataOwnerUid) && dataOwnerUid !== loginUid;

  const pendingFresh =
    !isAuthorizedMember &&
    (options?.freshOwnBank === true || (await hasPendingCreateOwnBank(email)));
  const freshOwnBank = pendingFresh && dataOwnerUid === loginUid;

  if (isAuthorizedMember && email?.trim()) {
    const registered = await registerAuthorizedMemberLogin(dataOwnerUid, email, loginUid);
    if (!registered.ok) {
      console.warn('[auth] registerAuthorizedMemberLogin no login:', registered.error);
    }
  }
  try {
    if (freshOwnBank) {
      // Novo banco: zero import de cadastros/sessões/aplicadores de outros owners.
      await prepareFreshOwnBankLocalSession(dataOwnerUid);
    } else {
      await migrateDeviceDataOnLogin(dataOwnerUid);
      await migrateLegacyToDexie(dataOwnerUid);
      await migratePreCadastrosFromAppMeta(dataOwnerUid);
    }
  } catch (error) {
    console.warn('[auth] migrateDeviceDataOnLogin falhou:', error);
  }
  setAuthUidState(loginUid, dataOwnerUid, true);

  // Membro/chefe: aplicar wipe remoto ANTES da UI ler o IndexedDB.
  try {
    await applyTeamWipeIfNeeded(dataOwnerUid, loginUid);
  } catch (error) {
    console.warn('[auth] applyTeamWipeIfNeeded no login falhou:', error);
  }

  return { dataOwnerUid, isAuthorizedMember, freshOwnBank };
}

/** Prepara sessão de sync: permissões, migrações, wipe remoto, e-mails autorizados. */
export async function prepareSyncSession(
  loginUid: string,
  email: string | null,
): Promise<SyncSessionInfo> {
  const access = await resolveLocalSessionAfterLogin(loginUid, email);
  if (access.isAuthorizedMember && email) {
    const registered = await registerAuthorizedMemberLogin(access.dataOwnerUid, email, loginUid);
    if (!registered.ok) {
      // Não bloqueia sync: RLS já libera por e-mail em member_lookup.
      console.warn(
        '[sync] registerAuthorizedMemberLogin (seguindo sync):',
        registered.error ??
          'Não foi possível registrar member_uid_lookup; acesso por e-mail continua válido.',
      );
    }
  }
  try {
    await applyTeamWipeIfNeeded(access.dataOwnerUid, loginUid);
  } catch (error) {
    console.warn('[sync] applyTeamWipeIfNeeded falhou (seguindo sync):', error);
  }
  if (!access.isAuthorizedMember) {
    try {
      await pullAuthorizedEmailsToLocal(access.dataOwnerUid);
    } catch (error) {
      console.warn('[sync] pullAuthorizedEmailsToLocal falhou (seguindo sync):', error);
    }
  }
  return access;
}
