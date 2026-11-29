/**
 * Faixas etárias Fuzileiros Navais.
 *
 * - `faixaEtariaFn`: faixas estendidas 50–54 / 55–60 (abdominal remador e prancha
 *   alternativa do TAF ano-base 2026 — CGCFN-108 Rev. 2 §5.3.7 / §5.5.2 f).
 * - `faixaEtariaFnUnificada`: Rev. 2 unifica ≥50 em `50+` (corrida 3200, flexões).
 */

export type FaixaEtariaFn =
  | '18-25'
  | '26-33'
  | '34-39'
  | '40-45'
  | '46-49'
  | '50-54'
  | '55-60';

export type FaixaEtariaFnUnificada =
  | '18-25'
  | '26-33'
  | '34-39'
  | '40-45'
  | '46-49'
  | '50+';

export function faixaEtariaFn(idadeAnos: number): FaixaEtariaFn | null {
  if (idadeAnos < 18) return null;
  if (idadeAnos <= 25) return '18-25';
  if (idadeAnos <= 33) return '26-33';
  if (idadeAnos <= 39) return '34-39';
  if (idadeAnos <= 45) return '40-45';
  if (idadeAnos <= 49) return '46-49';
  if (idadeAnos <= 54) return '50-54';
  return '55-60';
}

/** Faixa etária Rev. 2 com faixa única ≥50. */
export function faixaEtariaFnUnificada(idadeAnos: number): FaixaEtariaFnUnificada | null {
  if (idadeAnos < 18) return null;
  if (idadeAnos <= 25) return '18-25';
  if (idadeAnos <= 33) return '26-33';
  if (idadeAnos <= 39) return '34-39';
  if (idadeAnos <= 45) return '40-45';
  if (idadeAnos <= 49) return '46-49';
  return '50+';
}
