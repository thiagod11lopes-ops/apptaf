/** Helpers compartilhados das tabelas Armada (tempos máximos por nota). */

export const NOTAS_DESC_ARMADA = [100, 90, 80, 70, 60, 50] as const;

export function mmssParaSegundosArmada(mmss: string): number {
  const parts = mmss.trim().split(':');
  if (parts.length !== 2) throw new Error(`Tempo inválido: ${mmss}`);
  const mm = parseInt(parts[0]!, 10);
  const ss = parseInt(parts[1]!, 10);
  if (!Number.isFinite(mm) || !Number.isFinite(ss)) throw new Error(`Tempo inválido: ${mmss}`);
  return mm * 60 + ss;
}

/** Ordem da norma 50…100 → limites internos [100, 90, 80, 70, 60, 50]. */
export function limitesTempoPorNota(
  t50: string,
  t60: string,
  t70: string,
  t80: string,
  t90: string,
  t100: string,
): readonly number[] {
  return [t100, t90, t80, t70, t60, t50].map(mmssParaSegundosArmada) as readonly number[];
}

export function formatSecToMmss(sec: number): string {
  const totalMin = Math.floor(sec / 60);
  const s = sec % 60;
  return `${totalMin.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}
