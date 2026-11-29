/**
 * Períodos de tabela Armada (Anexo P / baseline 2026).
 */

import { resolveAnoBaseTaf } from './anoBaseTaf';

/** Anos oferecidos no seletor do Aplicar TAF (Etapa 3+). */
export const ANOS_BASE_TAF_SELETOR = [2026, 2027, 2028, 2029, 2030, 2031] as const;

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

/** Prancha isométrica liberada no TAF Armada a partir de 2027. */
export function pranchaArmadaDisponivel(anoBase?: number | null): boolean {
  return periodoPranchaArmada(anoBase) != null;
}

/** Natação 450 m (alternativa à corrida) — tabelas Anexo P a partir de 2027. */
export function natacao450Disponivel(anoBase?: number | null): boolean {
  return resolveAnoBaseTaf(anoBase) >= 2027;
}

/**
 * Caminhada 4.800 m — alternativa transitória até 2031
 * (somente se impossibilitado de corrida e de natação 450 m).
 */
export function caminhadaDisponivel(anoBase?: number | null): boolean {
  return resolveAnoBaseTaf(anoBase) <= 2031;
}

/**
 * Armada + ano ≥ 2027 → tabelas Anexo P.
 * CFN (ou Armada &lt; 2027) → prancha CFN / alternativa 2026.
 */
export function usaTabelaPranchaArmada(
  modoTafNaval: boolean,
  anoBase?: number | null,
): boolean {
  return !modoTafNaval && pranchaArmadaDisponivel(anoBase);
}
