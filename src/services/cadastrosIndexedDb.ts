export type CadastroItemPersist = {
  id: string;
  nip: string;
  nome: string;
  dataNascimento: string;
  categoria: 'Oficiais' | 'Praças';
  /** Sexo biológico para tabelas da norma (M/F). Padrão M se omitido. */
  sexo?: 'M' | 'F';
  oficial?: string;
  praca?: string;
  /**
   * Vínculo militar (formulário Realizar Cadastro) — exclusivo.
   * `rm2` → o sistema exibe "RM2" à direita do posto/graduação.
   */
  vinculo?: 'carreira' | 'rm2';
  /** Tempos TAF (Registrador de TAF), preenchidos quando houver registro */
  tempoCorrida?: string;
  tempoNatacao?: string;
  tempoCaminhada?: string;
  /** Natação 450 m (alternativa à corrida Armada, ≥2027). */
  tempoNatacao450?: string;
  /** Nota da corrida (ex.: 50–100 ou REPROVADO) */
  notaCorrida?: string;
  /** Nota da caminhada 4.800 m (ex.: 50–100 ou REPROVADO) */
  notaCaminhada?: string;
  /** Nota da natação (feminino: 50–100 ou REPROVADO) */
  notaNatacao?: string;
  /** Nota da natação 450 m (ex.: 50–100 ou REPROVADO) */
  notaNatacao450?: string;
  /** Resultado da prova de natação (Registrador de TAF) */
  resultadoNatacao?: 'aprovado' | 'reprovado';
  /** Resultado da prova de permanência (Aplicar TAF) */
  resultadoPermanencia?: 'aprovado' | 'reprovado';
  /** Tempo registrado na permanência (MM:SS, ex.: 10:00) */
  tempoPermanencia?: string;
  /** Data do registro TAF (DD/MM/AAAA) por modalidade */
  dataTafCorrida?: string;
  dataTafNatacao?: string;
  dataTafCaminhada?: string;
  dataTafNatacao450?: string;
  dataTafPermanencia?: string;
  /**
   * TAF Armada: corrida 2.400 m, caminhada 4.800 m ou natação 450 m —
   * indica qual prevalece quando mais de uma existe.
   */
  modalidadeDistanciaAtiva?: 'corrida' | 'caminhada' | 'natacao_450';
  /** Rúbrica do candidato (SVG data URL) por modalidade */
  rubricaCorridaSvg?: string;
  rubricaNatacaoSvg?: string;
  rubricaCaminhadaSvg?: string;
  rubricaNatacao450Svg?: string;
  rubricaPermanenciaSvg?: string;
  /** Fuzileiros Navais — flexões e abdominais */
  repsFlexaoBarra?: number;
  notaFlexaoBarra?: string;
  dataTafFlexaoBarra?: string;
  repsFlexaoSolo?: number;
  notaFlexaoSolo?: string;
  dataTafFlexaoSolo?: string;
  repsAbdominalRemador?: number;
  notaAbdominalRemador?: string;
  dataTafAbdominalRemador?: string;
  tempoAbdominalPrancha?: string;
  notaAbdominalPrancha?: string;
  dataTafAbdominalPrancha?: string;
  /**
   * Norma TAF do militar: 'armada' (padrão) ou 'cfn' (Fuzileiros Navais).
   * Determina qual conjunto de provas e graduações se aplica.
   */
  normaTaf?: 'armada' | 'cfn';
  /**
   * Ano-base do TAF-a usado nos índices (CGCFN-108).
   * Omitido em legados → tratar como 2026 (`resolveAnoBaseTaf`).
   */
  anoBaseTaf?: number;
  /** Unix ms — usado na sincronização offline (mais recente prevalece). */
  updatedAt?: number;
};

import { toCadastroLight } from '../utils/cadastroLight';
import { waitForAuthenticatedUid, resolveStorageOwnerUid, getCachedDataOwnerUid } from './firebase/authUid';
import { getTafDatabase } from '../offline-first/db/tafDatabase';
import { dataStore } from '../offline-first/store/DataStore';
import {
  getCadastrosListCached,
  invalidateCadastrosListCache,
  isCadastrosListCacheWarm,
  peekCadastrosListCache,
} from './cadastrosListCache';
import {
  readOfflineCloudEntry,
  upsertCadastroOffline,
  upsertCadastrosLoteOffline,
  deleteCadastroOffline,
} from './offline/offlineCloudEngine';

export {
  invalidateCadastrosListCache,
  isCadastrosListCacheWarm,
  peekCadastrosListCache,
};
function useOfflineFirstDb(): boolean {
  return getTafDatabase() != null;
}

const DB_NAME = 'taf_cadastros_db';
const DB_VERSION = 1;
const STORE_NAME = 'cadastros';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB não está disponível neste ambiente.'));
      return;
    }

    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllCadastrosLocal(): Promise<CadastroItemPersist[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => resolve((req.result as CadastroItemPersist[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function clearLocalCadastros(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Sem IndexedDB.
  }
  invalidateCadastrosListCache();
}

async function resolveCloudCadastros(
  uid: string,
  opts?: { includeDemo?: boolean },
): Promise<CadastroItemPersist[]> {
  if (useOfflineFirstDb()) return dataStore.getCadastros(uid, opts);
  const entry = await readOfflineCloudEntry(uid, { autoSync: false });
  return entry.cadastros;
}

export async function getAllCadastros(opts?: {
  includeDemo?: boolean;
}): Promise<CadastroItemPersist[]> {
  if (useOfflineFirstDb()) {
    try {
      const uid = await Promise.race([
        resolveStorageOwnerUid(),
        new Promise<string | null>((resolve) => {
          setTimeout(() => resolve(getCachedDataOwnerUid()), 8000);
        }),
      ]);
      return await getCadastrosListCached(uid, opts, (owner) =>
        dataStore.getCadastros(owner, { includeDemo: true }),
      );
    } catch {
      // Fallback: lista local sem bloquear o fluxo de aplicar resultado.
      try {
        const uid = getCachedDataOwnerUid();
        return await getCadastrosListCached(uid, opts, (owner) =>
          dataStore.getCadastros(owner, { includeDemo: true }),
        );
      } catch {
        return [];
      }
    }
  }
  try {
    const uid = await waitForAuthenticatedUid(8000);
    if (uid) {
      return await getCadastrosListCached(uid, opts, async (owner) => {
        const entry = await readOfflineCloudEntry(owner ?? uid, { autoSync: false });
        return entry.cadastros;
      });
    }
  } catch {
    // segue para local
  }
  return getCadastrosListCached(null, opts, () => getAllCadastrosLocal());
}

function publicarLookupAgendamento(item: CadastroItemPersist): void {
  void import('./agendamentoMilitarLookup')
    .then(({ upsertMilitarLookupFromCadastro }) => upsertMilitarLookupFromCadastro(item))
    .catch(() => undefined);
}

/** Cadastro criado pelo usuário (não reimport do lookup) libera o bloqueio pós-wipe. */
function maybeClearFreshBankAfterUserCadastro(items: CadastroItemPersist[]): void {
  const hasUserCadastro = items.some((item) => !String(item.id || '').startsWith('agendamento_'));
  if (!hasUserCadastro) return;
  void import('../offline-first/db/migration')
    .then(async ({ clearFreshBankFlag }) => {
      const { getCachedDataOwnerUid } = await import('./firebase/authUid');
      await clearFreshBankFlag(getCachedDataOwnerUid());
    })
    .catch(() => undefined);
}

export async function addCadastro(item: CadastroItemPersist): Promise<void> {
  if (useOfflineFirstDb()) {
    const uid = await resolveStorageOwnerUid();
    await dataStore.upsertCadastro(item, uid);
    invalidateCadastrosListCache();
    publicarLookupAgendamento(item);
    maybeClearFreshBankAfterUserCadastro([item]);
    return;
  }
  const uid = await waitForAuthenticatedUid();
  if (uid) {
    await upsertCadastroOffline(uid, item);
    invalidateCadastrosListCache();
    publicarLookupAgendamento(item);
    return;
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(item.id);
      getReq.onsuccess = () => {
        const existing = getReq.result as CadastroItemPersist | undefined;
        const merged = existing ? { ...existing, ...item } : item;
        const putReq = store.put(merged);
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      };
      getReq.onerror = () => reject(getReq.error);
    });
  } catch {
    // Sem impedir a funcionalidade da UI.
  }
  invalidateCadastrosListCache();
  publicarLookupAgendamento(item);
  maybeClearFreshBankAfterUserCadastro([item]);
}

export async function addCadastrosEmLote(items: CadastroItemPersist[]): Promise<void> {
  if (items.length === 0) return;
  if (useOfflineFirstDb()) {
    const uid = await resolveStorageOwnerUid();
    await dataStore.upsertCadastrosBatch(items, uid);
    invalidateCadastrosListCache();
    for (const item of items) publicarLookupAgendamento(item);
    maybeClearFreshBankAfterUserCadastro(items);
    return;
  }
  const uid = await waitForAuthenticatedUid();
  if (uid) {
    await upsertCadastrosLoteOffline(uid, items);
    invalidateCadastrosListCache();
    for (const item of items) publicarLookupAgendamento(item);
    maybeClearFreshBankAfterUserCadastro(items);
    return;
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Sem impedir a funcionalidade da UI.
  }
  invalidateCadastrosListCache();
  for (const item of items) publicarLookupAgendamento(item);
  maybeClearFreshBankAfterUserCadastro(items);
}

export async function deleteCadastro(id: string): Promise<void> {
  if (useOfflineFirstDb()) {
    const uid = await resolveStorageOwnerUid();
    await dataStore.deleteCadastro(id, uid);
    invalidateCadastrosListCache();
    return;
  }
  const uid = await waitForAuthenticatedUid();
  if (uid) {
    await deleteCadastroOffline(uid, id);
    invalidateCadastrosListCache();
    return;
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Sem impedir a UX.
  }
  invalidateCadastrosListCache();
}
