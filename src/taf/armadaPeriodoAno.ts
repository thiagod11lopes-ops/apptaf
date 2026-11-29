/**
 * Períodos de tabela Armada (Anexo P / baseline 2026).
 * Usado pelo motor de notas — ainda sem seletor de UI (Etapa 2).
 */

import { resolveAnoBaseTaf } from './anoBaseTaf';

/** Corrida 2400 m masculino — Anexo P §1.1. */
export type PeriodoCorrida2400M = '2026' | '2027-2028' | '2029-2030' | '2031+';

/** Corrida 2400 m feminino — Anexo P §1.2 (2026≡2027). */
export type PeriodoCorrida2400F = '2026-2027' | '2028-2030' | '2031+';

/** Natação 50 m — Anexo P §2.3–2.4 (2026≡2027-2028). */
export type PeriodoNatacao50 = '2026-2028' | '2029-2030' | '2031+';

/** Prancha isométrica Armada — Anexo P §3 (a partir de 2027). */
export type PeriodoPranchaArmada = '2027-2028' | '2029-2030' | '2031+';

export function periodoCorrida2400M(anoBase?: number | null): PeriodoCorrida2400M {
  const a = resolveAnoBaseTaf(anoBase);
  if (a <= 2026) return '2026';
  if (a <= 2028) return '2027-2028';
  if (a <= 2030) return '2029-2030';
  return '2031+';
}

export function periodoCorrida2400F(anoBase?: number | null): PeriodoCorrida2400F {
  const a = resolveAnoBaseTaf(anoBase);
  if (a <= 2027) return '2026-2027';
  if (a <= 2030) return '2028-2030';
  return '2031+';
}

export function periodoNatacao50(anoBase?: number | null): PeriodoNatacao50 {
  const a = resolveAnoBaseTaf(anoBase);
  if (a <= 2028) return '2026-2028';
  if (a <= 2030) return '2029-2030';
  return '2031+';
}

/** `null` se ano-base &lt; 2027 (prova ainda não exigida para Armada). */
export function periodoPranchaArmada(anoBase?: number | null): PeriodoPranchaArmada | null {
  const a = resolveAnoBaseTaf(anoBase);
  if (a < 2027) return null;
  if (a <= 2028) return '2027-2028';
  if (a <= 2030) return '2029-2030';
  return '2031+';
}
