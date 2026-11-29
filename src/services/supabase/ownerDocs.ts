import { requireSupabase } from '../../config/supabase';
import { getActiveTeamKey, isCloudDataEncrypted, maybeDecryptFromCloud, maybeEncryptForCloud } from './e2eCrypto';

export type CloudDocRow = {
  id: string;
  owner_uid: string;
  data: Record<string, unknown>;
  updated_at: number;
  deleted?: boolean;
};

/** Tabelas com soft-delete (`deleted boolean`). Rubricas/senhas não têm essa coluna. */
const TABLES_WITH_DELETED = new Set([
  'cadastros',
  'sessoes',
  'aplicadores',
  'pre_cadastros',
  'restritos',
  'fatores_risco',
]);

/** PostgREST/Supabase limita ~1000 por request — sem paginação o LWW acha que falta dado na nuvem. */
const PAGE_SIZE = 1000;
/**
 * Páginas da coluna `data` (cifrada). Menor que o teto do PostgREST para o Chrome
 * Android não segurar mil blobs + o plaintext no mesmo pico.
 */
const DATA_PAGE_SIZE = 80;

function tableSupportsDeleted(table: string): boolean {
  return TABLES_WITH_DELETED.has(table);
}

/** Upsert genérico de documento JSON por (owner_uid, id). */
export async function upsertOwnerDoc(
  table: string,
  ownerUid: string,
  id: string,
  data: Record<string, unknown>,
  updatedAt: number,
  deleted = false,
): Promise<void> {
  const sb = requireSupabase();
  const encrypted = await maybeEncryptForCloud({ ...data, id });
  const payload: Record<string, unknown> = {
    id,
    owner_uid: ownerUid,
    data: encrypted,
    updated_at: updatedAt || Date.now(),
  };
  if (tableSupportsDeleted(table)) {
    payload.deleted = deleted;
  }
  const { error } = await sb.from(table).upsert(payload, { onConflict: 'owner_uid,id' });
  if (error) throw new Error(error.message);
}

function selectColumns(table: string): string {
  return tableSupportsDeleted(table)
    ? 'id, owner_uid, data, updated_at, deleted'
    : 'id, owner_uid, data, updated_at';
}

/** Lê um único doc (owner_uid, id) — evita listar/descriptografar a tabela inteira. */
export async function getOwnerDoc(
  table: string,
  ownerUid: string,
  id: string,
): Promise<CloudDocRow | null> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from(table)
    .select(selectColumns(table))
    .eq('owner_uid', ownerUid)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  try {
    const mapped = await mapDecryptedRows([data as CloudDocRow]);
    return mapped[0] ?? null;
  } catch {
    // Rubrica/doc único ilegível não deve derrubar o download do cadastro.
    return null;
  }
}

/** PostgREST: lotes de `.in('id', …)` — evita full scan de tabelas grandes (rúbricas). */
const OWNER_DOCS_BY_ID_CHUNK = 80;

/**
 * Lê vários docs por id (mesmo owner). Nunca lista a tabela inteira.
 * Ids ausentes simplesmente não aparecem no mapa.
 */
export async function getOwnerDocsByIds(
  table: string,
  ownerUid: string,
  ids: string[],
): Promise<Map<string, CloudDocRow>> {
  const unique = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  const out = new Map<string, CloudDocRow>();
  if (unique.length === 0) return out;

  const sb = requireSupabase();
  for (let i = 0; i < unique.length; i += OWNER_DOCS_BY_ID_CHUNK) {
    const chunk = unique.slice(i, i + OWNER_DOCS_BY_ID_CHUNK);
    const { data, error } = await sb
      .from(table)
      .select(selectColumns(table))
      .eq('owner_uid', ownerUid)
      .in('id', chunk);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as CloudDocRow[];
    try {
      const mapped = await mapDecryptedRows(rows);
      for (const row of mapped) {
        out.set(row.id, row);
      }
    } catch {
      // Chunk ilegível: tenta um a um para não perder os legíveis.
      for (const id of chunk) {
        const one = await getOwnerDoc(table, ownerUid, id);
        if (one) out.set(id, one);
      }
    }
  }
  return out;
}

export const E2E_KEY_MISMATCH_CODE = 'E2E_KEY_MISMATCH';
export const E2E_KEY_MISMATCH_MESSAGE =
  'A chave de criptografia deste aparelho não abre os dados da nuvem (BNC). Saia da conta e entre novamente com e-mail e senha neste aparelho para alinhar a chave do banco.';

/** Acumulador de falhas de decrypt na listagem — usado para não podar LWW em snapshot parcial. */
let ownerDocsDecryptFailureAccum = 0;

export function resetOwnerDocsDecryptFailureAccum(): void {
  ownerDocsDecryptFailureAccum = 0;
}

export function getOwnerDocsDecryptFailureAccum(): number {
  return ownerDocsDecryptFailureAccum;
}

function yieldDecryptPage(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function throwKeyMismatch(decryptFailures: number): never {
  const err = new Error(
    `${E2E_KEY_MISMATCH_CODE}: ${E2E_KEY_MISMATCH_MESSAGE} (${decryptFailures} registro(s) ilegíveis).`,
  );
  (err as Error & { code?: string }).code = E2E_KEY_MISMATCH_CODE;
  throw err;
}

function countEncryptedRows(rows: CloudDocRow[]): number {
  let encryptedSeen = 0;
  for (const row of rows) {
    if (isCloudDataEncrypted(row.data ?? {})) encryptedSeen += 1;
  }
  return encryptedSeen;
}

/**
 * Descriptografa um lote. `throwIfNoneReadable` fica falso na listagem paginada:
 * uma página vazia não pode abortar o resto da tabela.
 */
async function mapDecryptedRows(
  rows: CloudDocRow[],
  throwIfNoneReadable = true,
): Promise<CloudDocRow[]> {
  const out: CloudDocRow[] = [];
  let decryptFailures = 0;
  let encryptedSeen = 0;
  for (const row of rows) {
    const raw = row.data ?? {};
    if (isCloudDataEncrypted(raw)) encryptedSeen += 1;
    try {
      out.push({
        ...row,
        deleted: row.deleted ?? false,
        data: await maybeDecryptFromCloud(raw),
      });
    } catch (error) {
      decryptFailures += 1;
      console.warn(
        `[e2e] não foi possível descriptografar ${row.id}:`,
        error instanceof Error ? error.message : error,
      );
    }
  }
  ownerDocsDecryptFailureAccum += decryptFailures;
  // Nenhum registro legível com a chave atual → chave errada neste aparelho.
  if (throwIfNoneReadable && encryptedSeen > 0 && out.length === 0 && decryptFailures > 0) {
    throwKeyMismatch(decryptFailures);
  }
  // Parcial: mantém só os legíveis — o sync NÃO deve podar ausência nesse ciclo.
  return out;
}

/** Junta páginas já descriptografadas e só então decide chave errada. */
function finishPagedDecrypt(
  all: CloudDocRow[],
  encryptedSeen: number,
  failuresBefore: number,
): CloudDocRow[] {
  const failures = ownerDocsDecryptFailureAccum - failuresBefore;
  if (encryptedSeen > 0 && all.length === 0 && failures > 0) {
    throwKeyMismatch(failures);
  }
  return all;
}

const HEAL_TABLES = [
  'cadastros',
  'cadastro_rubricas',
  'sessoes',
  'sessao_rubricas',
  'aplicadores',
  'aplicador_senhas',
  'pre_cadastros',
  'restritos',
  'fatores_risco',
] as const;

/**
 * Após desbloquear a chave correta (senha): remove na nuvem docs cifrados
 * que esta chave não abre (lixo de chave antiga / outro aparelho).
 * Assim o próximo sync reenvia os dados locais com a chave alinhada.
 */
export async function purgeUndecryptableOwnerDocs(ownerUid: string): Promise<number> {
  if (!ownerUid.trim() || !getActiveTeamKey()) return 0;
  const sb = requireSupabase();
  let removed = 0;

  for (const table of HEAL_TABLES) {
    let from = 0;
    for (;;) {
      const { data, error } = await sb
        .from(table)
        .select('id, data')
        .eq('owner_uid', ownerUid)
        .order('id', { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      const chunk = (data ?? []) as Array<{ id: string; data: unknown }>;
      for (const row of chunk) {
        const payload = (row.data ?? {}) as Record<string, unknown>;
        if (!isCloudDataEncrypted(payload)) continue;
        try {
          await maybeDecryptFromCloud(payload);
        } catch {
          await deleteOwnerDoc(table, ownerUid, row.id);
          removed += 1;
        }
      }
      if (chunk.length < PAGE_SIZE) break;
      from += PAGE_SIZE;
    }
  }

  return removed;
}

/** Lista todos os docs do owner (paginado — evita corte em 1000). */
export async function listOwnerDocs(
  table: string,
  ownerUid: string,
): Promise<CloudDocRow[]> {
  const sb = requireSupabase();
  const all: CloudDocRow[] = [];
  let from = 0;
  let encryptedSeen = 0;
  const failuresBefore = ownerDocsDecryptFailureAccum;

  for (;;) {
    const { data, error } = await sb
      .from(table)
      .select(selectColumns(table))
      .eq('owner_uid', ownerUid)
      .order('id', { ascending: true })
      .range(from, from + DATA_PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const chunk = (data ?? []) as CloudDocRow[];
    if (chunk.length === 0) break;
    encryptedSeen += countEncryptedRows(chunk);
    all.push(...(await mapDecryptedRows(chunk, false)));
    if (chunk.length < DATA_PAGE_SIZE) break;
    from += DATA_PAGE_SIZE;
    await yieldDecryptPage();
  }

  return finishPagedDecrypt(all, encryptedSeen, failuresBefore);
}

/** Lista documentos alterados desde um timestamp (sync incremental, paginado). */
export async function listOwnerDocsSince(
  table: string,
  ownerUid: string,
  sinceUpdatedAt: number,
): Promise<CloudDocRow[]> {
  return listOwnerDocsAfterCursor(table, ownerUid, { updated_at: sinceUpdatedAt, id: '' }, Number.MAX_SAFE_INTEGER);
}

export type OwnerDocCursor = { updated_at: number; id: string };

/**
 * Paginação keyset estável: (updated_at, id) > cursor AND updated_at <= upperBound.
 * Inclui tombstones (coluna deleted) — não filtra deleted=false.
 */
export async function listOwnerDocsAfterCursor(
  table: string,
  ownerUid: string,
  cursor: OwnerDocCursor,
  upperBound: number,
): Promise<CloudDocRow[]> {
  const sb = requireSupabase();
  const all: CloudDocRow[] = [];
  let pageCursor: OwnerDocCursor = { ...cursor };
  let encryptedSeen = 0;
  const failuresBefore = ownerDocsDecryptFailureAccum;

  for (;;) {
    let query = sb
      .from(table)
      .select(selectColumns(table))
      .eq('owner_uid', ownerUid)
      .lte('updated_at', upperBound)
      .order('updated_at', { ascending: true })
      .order('id', { ascending: true })
      .limit(DATA_PAGE_SIZE);

    // Primeira página após watermark: updated_at >= cursor (overlap seguro).
    // Páginas seguintes: keyset estrito (updated_at, id) > pageCursor.
    if (!pageCursor.id) {
      query = query.gte('updated_at', pageCursor.updated_at);
    } else {
      query = query.or(
        `and(updated_at.gt.${pageCursor.updated_at}),and(updated_at.eq.${pageCursor.updated_at},id.gt.${pageCursor.id})`,
      );
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const chunk = (data ?? []) as CloudDocRow[];
    if (chunk.length === 0) break;
    encryptedSeen += countEncryptedRows(chunk);
    const last = chunk[chunk.length - 1]!;
    pageCursor = { updated_at: last.updated_at, id: last.id };
    all.push(...(await mapDecryptedRows(chunk, false)));
    if (chunk.length < DATA_PAGE_SIZE) break;
    await yieldDecryptPage();
  }

  return finishPagedDecrypt(all, encryptedSeen, failuresBefore);
}

export type OwnerDocMetadata = {
  id: string;
  owner_uid: string;
  updated_at: number;
  deleted: boolean;
};

/** Metadados públicos sem decrypt — id/owner_uid/updated_at/deleted. */
export async function listOwnerDocMetadata(
  table: string,
  ownerUid: string,
): Promise<OwnerDocMetadata[]> {
  const sb = requireSupabase();
  const all: OwnerDocMetadata[] = [];
  let from = 0;
  const cols = tableSupportsDeleted(table)
    ? 'id, owner_uid, updated_at, deleted'
    : 'id, owner_uid, updated_at';

  for (;;) {
    const { data, error } = await sb
      .from(table)
      .select(cols)
      .eq('owner_uid', ownerUid)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const chunk = (data ?? []) as Array<{
      id: string;
      owner_uid: string;
      updated_at: number;
      deleted?: boolean;
    }>;
    for (const row of chunk) {
      all.push({
        id: row.id,
        owner_uid: row.owner_uid,
        updated_at: row.updated_at,
        deleted: row.deleted === true,
      });
    }
    if (chunk.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

/**
 * Só soft-deletes — metadados sem coluna `data` (sem blob cifrado / sem decrypt).
 * Usado pelo sync para detectar exclusões sem baixar a tabela inteira.
 */
export async function listOwnerDeletedDocMetadata(
  table: string,
  ownerUid: string,
): Promise<OwnerDocMetadata[]> {
  if (!tableSupportsDeleted(table)) return [];
  const sb = requireSupabase();
  const all: OwnerDocMetadata[] = [];
  let from = 0;

  for (;;) {
    const { data, error } = await sb
      .from(table)
      .select('id, owner_uid, updated_at, deleted')
      .eq('owner_uid', ownerUid)
      .eq('deleted', true)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const chunk = (data ?? []) as Array<{
      id: string;
      owner_uid: string;
      updated_at: number;
      deleted?: boolean;
    }>;
    for (const row of chunk) {
      all.push({
        id: row.id,
        owner_uid: row.owner_uid,
        updated_at: row.updated_at,
        deleted: true,
      });
    }
    if (chunk.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

/** Soft-deletes alterados desde `sinceUpdatedAt` (metadados apenas). */
export async function listOwnerDeletedDocMetadataSince(
  table: string,
  ownerUid: string,
  sinceUpdatedAt: number,
): Promise<OwnerDocMetadata[]> {
  if (!tableSupportsDeleted(table)) return [];
  const sb = requireSupabase();
  const all: OwnerDocMetadata[] = [];
  let from = 0;
  const since = Math.max(0, Math.floor(sinceUpdatedAt));

  for (;;) {
    const { data, error } = await sb
      .from(table)
      .select('id, owner_uid, updated_at, deleted')
      .eq('owner_uid', ownerUid)
      .eq('deleted', true)
      .gte('updated_at', since)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const chunk = (data ?? []) as Array<{
      id: string;
      owner_uid: string;
      updated_at: number;
      deleted?: boolean;
    }>;
    for (const row of chunk) {
      all.push({
        id: row.id,
        owner_uid: row.owner_uid,
        updated_at: row.updated_at,
        deleted: true,
      });
    }
    if (chunk.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

/** IDs na nuvem ainda em texto plano (precisam reenvio com E2E ativo). */
export async function listPlaintextCloudDocIds(
  table: string,
  ownerUid: string,
): Promise<Set<string>> {
  if (!getActiveTeamKey()) {
    throw new Error(
      'Criptografia E2E obrigatória: chave da equipe não está ativa. Saia e entre novamente com e-mail e senha.',
    );
  }
  const sb = requireSupabase();
  const plain = new Set<string>();
  let from = 0;

  for (;;) {
    const { data, error } = await sb
      .from(table)
      .select('id, data')
      .eq('owner_uid', ownerUid)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const chunk = (data ?? []) as Array<{ id: string; data: unknown }>;
    for (const row of chunk) {
      if (!isCloudDataEncrypted(row.data ?? {})) plain.add(row.id);
    }
    if (chunk.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return plain;
}

export async function deleteOwnerDoc(table: string, ownerUid: string, id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from(table).delete().eq('owner_uid', ownerUid).eq('id', id);
  if (error) throw new Error(error.message);
}

/**
 * Apaga todas as linhas do owner na tabela.
 * PostgREST pode limitar deletes em massa — remove em lotes até zerar.
 */
export async function wipeOwnerTable(table: string, ownerUid: string): Promise<void> {
  const sb = requireSupabase();
  const BATCH = 500;
  for (let guard = 0; guard < 10_000; guard += 1) {
    const { data, error: selErr } = await sb
      .from(table)
      .select('id')
      .eq('owner_uid', ownerUid)
      .limit(BATCH);
    if (selErr) throw new Error(selErr.message);
    const ids = (data ?? [])
      .map((row) => (typeof row?.id === 'string' ? row.id : ''))
      .filter(Boolean);
    if (ids.length === 0) return;

    const { error: delErr } = await sb
      .from(table)
      .delete()
      .eq('owner_uid', ownerUid)
      .in('id', ids);
    if (delErr) throw new Error(delErr.message);
    if (ids.length < BATCH) return;
  }
  throw new Error(`wipeOwnerTable: não concluiu limpeza de ${table}`);
}

export function rowToDoc<T extends { id: string }>(row: CloudDocRow): T {
  return {
    ...(row.data as object),
    id: row.id,
    updatedAt: typeof (row.data as { updatedAt?: number }).updatedAt === 'number'
      ? (row.data as { updatedAt: number }).updatedAt
      : row.updated_at,
    deleted: row.deleted,
  } as unknown as T;
}
