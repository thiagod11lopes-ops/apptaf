import type { CadastroItemPersist } from '../services/cadastrosIndexedDb';
import type { AplicadorItemPersist } from '../services/aplicadoresIndexedDb';
import type { SessaoAplicacaoTaf } from '../services/resultadosAplicadosIndexedDb';

export type SyncStatus =
  | 'local'
  | 'synced'
  | 'updated'
  | 'deleted'
  | 'conflict'
  /** @deprecated use updated/local/deleted */
  | 'pending'
  /** falha de envio na fila */
  | 'failed';
export type OperationType = 'CREATE' | 'UPDATE' | 'DELETE';
export type QueueStatus = 'pending' | 'processing' | 'done' | 'failed';
export type ConnectivityState = 'ONLINE' | 'OFFLINE' | 'DEGRADED' | 'SYNCING';
export type CollectionName = 'cadastros' | 'sessoes' | 'aplicadores' | 'pre_cadastros';

export interface SyncableMeta {
  createdAt: number;
  updatedAt: number;
  version: number;
  deviceId: string;
  userId: string | null;
  syncStatus: SyncStatus;
  syncVersion?: number;
  /** Versão de sincronização conhecida pelo dispositivo antes da alteração local. Usada futuramente para detecção causal de conflitos. */
  baseVersion?: number;
  deleted: boolean;
  deletedAt?: number;
  deletedBy?: string;
  lastModifiedBy: string;
  lastSync?: number;
  updatedBy?: string;
}

export interface CadastroRecord extends CadastroItemPersist, SyncableMeta {
  ownerUid: string;
}

export interface SessaoRecord extends SessaoAplicacaoTaf, SyncableMeta {
  ownerUid: string;
}

export interface AplicadorRecord extends AplicadorItemPersist, SyncableMeta {
  ownerUid: string;
}

import type { TipoProvaTAF } from '../../taf/tafProvaTypes';
import type { NormaTafPreCadastro } from '../../services/preCadastroTafStorage';

export type PreCadastroParticipante = {
  nip: string;
  nomeMilitar: string;
  dataNascimento: string;
  sexo?: 'M' | 'F';
};

export interface PreCadastroRecord extends SyncableMeta {
  id: string;
  ownerUid: string;
  criadoEm: number;
  /** Número fixo na criação; ausente em registros legados. */
  numero?: number;
  /** Nome de código OTAN (Alfa…Zulu). */
  nomeCodigo?: string;
  tipoProva: TipoProvaTAF;
  normaTaf?: NormaTafPreCadastro;
  /** Ano-base do TAF-a; omitido em legados → 2026. */
  anoBaseTaf?: number;
  participantes: PreCadastroParticipante[];
}

export interface SyncQueueEntry {
  operationId: string;
  operationType: OperationType;
  collection: CollectionName;
  documentId: string;
  payload: string;
  timestamp: number;
  retries: number;
  status: QueueStatus;
  ownerUid: string;
  error?: string;
  /** Início do lease `processing` (crash recovery). */
  processingStartedAt?: number;
  /** Última tentativa de processamento. */
  lastAttemptAt?: number;
  /** Próxima tentativa elegível (backoff persistido). */
  nextAttemptAt?: number;
  /** Token do claim atômico — só o worker dono pode concluir. */
  attemptId?: string;
  /** syncVersion capturada no envio (Safe Sync Commit / 7.3). */
  sentSyncVersion?: number;
}

export interface ChangeLogEntry {
  id?: number;
  documentId: string;
  collection: CollectionName;
  action: OperationType;
  deviceId: string;
  userId: string | null;
  previousVersion: number;
  newVersion: number;
  timestamp: number;
  resolution?: string;
  details?: string;
}

export interface SyncLogEntry {
  id?: number;
  level: 'info' | 'warn' | 'error';
  category: 'sync' | 'connectivity' | 'queue' | 'audit' | 'e2e';
  message: string;
  timestamp: number;
  meta?: Record<string, unknown>;
}

export type ConflictAuditSide = {
  version: number | null;
  updatedAt: number | null;
  deviceId: string | null;
  operationId: string | null;
  userId: string | null;
  /** SHA-256 do conteúdo; nenhum dado de negócio em texto puro. */
  contentHash: string;
};

export type RealConflictAuditEntry = {
  conflictId: string;
  /** Hash estável usado apenas para deduplicação local. */
  conflictKey: string;
  collection: CollectionName;
  recordId: string;
  detectedAt: number;
  conflictType: string;
  local: ConflictAuditSide;
  remote: ConflictAuditSide;
  result: {
    winner: 'local' | 'remote';
    loser: 'local' | 'remote';
    action: 'upload' | 'download';
    reason: string;
  };
};

export interface SyncAuditEntry {
  id?: number;
  ownerUid: string;
  userId: string | null;
  userEmail?: string | null;
  deviceId: string;
  appVersion?: string;
  startedAt: number;
  finishedAt: number;
  durationMs: number;
  uploads: number;
  downloads: number;
  ignored: number;
  failures: number;
  errors: string[];
  errorMessage?: string | null;
  localTimeMs?: number;
  serverTimeMs?: number | null;
  clockDriftMs?: number;
  clockDriftWarning?: boolean;
  backupId?: number | null;
  result: 'SUCCESS' | 'PARTIAL_SUCCESS' | 'FAILED';
  strategy: 'last_write_wins';
  collectionCounts?: {
    cadastros: { local: number; remote: number };
    sessoes: { local: number; remote: number };
    aplicadores: { local: number; remote: number };
    pre_cadastros?: { local: number; remote: number };
  };
  deletions?: import('./tombstone').DeletionAuditEntry[];
  /** Auditoria de conflitos reais (detecção only; LWW continua decidindo). */
  realConflictCount?: number;
  realConflicts?: RealConflictAuditEntry[];
}

export interface LocalBackupSnapshot {
  id?: number;
  ownerUid: string;
  createdAt: number;
  cadastros: CadastroRecord[];
  sessoes: SessaoRecord[];
  aplicadores: AplicadorRecord[];
  /** Side tables — obrigatórias para não perder imagens no restore pré-sync. */
  cadastroRubricas?: import('./db/localDbRubricas').CadastroRubricasRecord[];
  sessaoRubricas?: import('./db/localDbRubricas').SessaoRubricasRecord[];
}

/** @deprecated LWW substitui resolução manual de conflitos */
export type ConflictResolution = {
  winner: 'local' | 'remote' | 'equal';
  record: CadastroRecord | SessaoRecord | AplicadorRecord;
  action: 'upload' | 'download' | 'skip';
  reason: string;
};
