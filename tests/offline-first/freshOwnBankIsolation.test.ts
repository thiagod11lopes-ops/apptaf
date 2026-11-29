import { describe, expect, it, beforeEach, vi } from 'vitest';
import { isCloudOwnerUid } from '../../src/utils/cloudOwnerUid';

vi.mock('../../src/offline-first/db/tafDatabase', () => ({
  getTafDatabase: () => null,
  getMeta: vi.fn(async () => null),
  setMeta: vi.fn(async () => undefined),
}));

vi.mock('../../src/services/firebase/authUid', () => ({
  getCachedLoginUid: () => '11111111-1111-4111-8111-111111111111',
}));

describe('isolamento multi-banco', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('reconhece UUIDs de nuvem', () => {
    expect(isCloudOwnerUid('11111111-1111-4111-8111-111111111111')).toBe(true);
    expect(isCloudOwnerUid('__local__')).toBe(false);
    expect(isCloudOwnerUid('firebase-abc')).toBe(false);
  });

  it('migrateDexieOwnerToOwner não mistura dois bancos nuvem distintos', async () => {
    const { migrateDexieOwnerToOwner } = await import('../../src/offline-first/db/migration');
    const otherBoss = '22222222-2222-4222-8222-222222222222';
    const newBoss = '33333333-3333-4333-8333-333333333333';
    const result = await migrateDexieOwnerToOwner(otherBoss, newBoss);
    expect(result).toEqual({ cadastros: 0, sessoes: 0, aplicadores: 0 });
  });

  it('migrateLegacyLocalToOwner não importa IDB legado para UUID de nuvem', async () => {
    const { migrateLegacyLocalToOwner } = await import('../../src/offline-first/db/migration');
    const newBoss = '33333333-3333-4333-8333-333333333333';
    const result = await migrateLegacyLocalToOwner(newBoss);
    expect(result).toEqual({ cadastros: 0, sessoes: 0, aplicadores: 0 });
  });
});
