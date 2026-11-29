import type { ResultadoCorridaItem } from '../navigation/types';
import type { AplicadorAssinaturaResumo } from '../types/aplicadorAssinatura';
import { resolveAnoBaseTaf } from '../taf/anoBaseTaf';
import type { NormaTafPreCadastro } from './preCadastroTafStorage';

export type TipoProvaAplicada =
  | 'corrida'
  | 'natacao'
  | 'permanencia'
  | 'caminhada'
  | 'natacao_450'
  | 'flexao_barra'
  | 'flexao_solo'
  | 'abdominal_remador'
  | 'abdominal_prancha';

export type SessaoAplicacaoTaf = {
  id: string;
  criadoEm: string;
  dataAplicacao: string;
  tipoProva: TipoProvaAplicada;
  resultados: ResultadoCorridaItem[];
  aplicadorAssinatura?: AplicadorAssinaturaResumo;
  /** armada (padrão) ou cfn — distingue histórico quando a prova é compartilhada (corrida, natação…). */
  normaTaf?: NormaTafPreCadastro;
  /**
   * Ano-base do TAF-a da sessão (índices CGCFN-108).
   * Omitido em legados → 2026 (`resolveAnoBaseTaf`).
   */
  anoBaseTaf?: number;
  /** Unix ms — usado na sincronização offline (mais recente prevalece). */
  updatedAt?: number;
};

import { resolveStorageOwnerUid, waitForAuthenticatedUid } from './firebase/authUid';
import { getTafDatabase } from '../offline-first/db/tafDatabase';
import { dataStore } from '../offline-first/store/DataStore';
import {
  readOfflineCloudEntry,
  upsertSessaoOffline,
  deleteSessaoOffline,
} from './offline/offlineCloudEngine';
import { invalidateSessoesListCache } from './sessoesListCache';

function useOfflineFirstDb(): boolean {
  return getTafDatabase() != null;
}

const DB_NAME = 'taf_aplicacoes_db';
const DB_VERSION = 1;
const STORE_NAME = 'sessoes';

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

export async function getAllSessoesAplicacaoLocal(): Promise<SessaoAplicacaoTaf[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const list = (req.result as SessaoAplicacaoTaf[]) || [];
        list.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function clearLocalSessoesAplicacao(): Promise<void> {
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
}

async function resolveCloudSessoes(uid: string): Promise<SessaoAplicacaoTaf[]> {
  const entry = await readOfflineCloudEntry(uid, { autoSync: false });
  return entry.sessoes;
}

export async function getAllSessoesAplicacao(opts?: {
  /** Inclui sessões do Modo Teste (demo-sess-*) — usado no Histórico. */
  includeDemo?: boolean;
}): Promise<SessaoAplicacaoTaf[]> {
  const { getSessoesListCached } = await import('./sessoesListCache');

  return getSessoesListCached(
    null,
    opts,
    async () => {
      if (useOfflineFirstDb()) {
        const uid = await resolveStorageOwnerUid();
        // Sempre lista completa no cache; includeDemo filtra na leitura.
        return dataStore.getSessoes(uid, { includeDemo: true });
      }
      const uid = await waitForAuthenticatedUid();
      if (uid) return resolveCloudSessoes(uid);
      return getAllSessoesAplicacaoLocal();
    },
  );
}

/** Sessões soft-deleted locais — usadas para não recriar cards virtuais no Histórico. */
export async function getDeletedSessoesAplicacao(): Promise<SessaoAplicacaoTaf[]> {
  if (!useOfflineFirstDb()) return [];
  const uid = await resolveStorageOwnerUid();
  return dataStore.getDeletedSessoes(uid);
}

export async function addSessaoAplicacao(
  input: Omit<SessaoAplicacaoTaf, 'id' | 'criadoEm'> & { id?: string },
): Promise<string> {
  const id = input.id ?? `sessao-${Date.now()}`;
  const sessao: SessaoAplicacaoTaf = {
    id,
    criadoEm: new Date().toISOString(),
    dataAplicacao: input.dataAplicacao,
    tipoProva: input.tipoProva,
    resultados: input.resultados,
    aplicadorAssinatura: input.aplicadorAssinatura,
    normaTaf: input.normaTaf,
    anoBaseTaf: resolveAnoBaseTaf(input.anoBaseTaf),
  };

  const uid = await resolveStorageOwnerUid();
  if (useOfflineFirstDb()) {
    await dataStore.upsertSessao(sessao, uid);
    invalidateSessoesListCache();
    return id;
  }

  const authUid = await waitForAuthenticatedUid();
  if (authUid) {
    await upsertSessaoOffline(authUid, sessao);
    invalidateSessoesListCache();
    return id;
  }

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(sessao);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Mantém fluxo da aplicação mesmo sem persistência.
  }

  invalidateSessoesListCache();
  return id;
}

export async function getSessaoAplicacaoById(id: string): Promise<SessaoAplicacaoTaf | null> {
  if (useOfflineFirstDb()) {
    const uid = await resolveStorageOwnerUid();
    return dataStore.getSessaoById(id, uid);
  }
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as SessaoAplicacaoTaf) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function updateSessaoAplicacao(sessao: SessaoAplicacaoTaf): Promise<void> {
  if (useOfflineFirstDb()) {
    const uid = await resolveStorageOwnerUid();
    await dataStore.upsertSessao(sessao, uid);
    invalidateSessoesListCache();
    return;
  }
  const uid = await waitForAuthenticatedUid();
  if (uid) {
    await upsertSessaoOffline(uid, sessao);
    invalidateSessoesListCache();
    return;
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(sessao);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // silencioso
  }
  invalidateSessoesListCache();
}

export async function deleteSessaoAplicacao(id: string): Promise<void> {
  if (!id.trim()) {
    throw new Error('ID da sessão inválido.');
  }
  if (useOfflineFirstDb()) {
    const uid = await resolveStorageOwnerUid();
    await dataStore.deleteSessao(id, uid);
    invalidateSessoesListCache();
    return;
  }
  const uid = await waitForAuthenticatedUid();
  if (uid) {
    await deleteSessaoOffline(uid, id);
    invalidateSessoesListCache();
    return;
  }
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onerror = () => reject(req.error ?? new Error('Falha ao excluir sessão.'));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Falha na transação de exclusão.'));
  });
  invalidateSessoesListCache();
}

export function tituloTipoProva(tipo: TipoProvaAplicada): string {
  switch (tipo) {
    case 'natacao':
      return 'Natação';
    case 'natacao_450':
      return 'Natação 450 m';
    case 'permanencia':
      return 'Permanência';
    case 'caminhada':
      return 'Caminhada';
    case 'flexao_barra':
      return 'Flexão na barra';
    case 'flexao_solo':
      return 'Flexão no solo';
    case 'abdominal_remador':
      return 'Abdominal remador';
    case 'abdominal_prancha':
      return 'Abdominal prancha';
    default:
      return 'Corrida';
  }
}
