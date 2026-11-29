/**
 * Ano-base do TAF-a e baseline do motor de notas.
 *
 * Migração CGCFN-108 2ª Revisão (2026):
 * - Etapa 0: persiste `anoBaseTaf` (default 2026).
 * - Etapa 1: índices CFN §5.5.2 alinhados à Rev. 2.
 * - Etapa 2: motor Armada por ano (Anexo P).
 * - Etapa 3: prancha isométrica Armada (≥2027) + seletor de ano-base na UI.
 * - Etapa 4: natação 450 m + caminhada até 2031.
 * - Etapa 5: matriz transitória CFN (remador 2026 → prancha ≥2027; força F 2027/2028).
 * - Etapa 6: fluxos administrativos (recurso/protesto, assentamentos, Anexos D/E/F).
 */

/** Ano-base padrão do app (baseline Rev. 2). */
export const ANO_BASE_TAF_DEFAULT = 2026 as const;

/** Revisão normativa de referência (documento oficial). */
export const CGCFN_108_REVISAO = 2 as const;

/** Ano de publicação da 2ª revisão. */
export const CGCFN_108_ANO_PUBLICACAO = 2026 as const;

export type AnoBaseTaf = number;

const ANO_MIN = 2021;
const ANO_MAX = 2100;

export function isAnoBaseTafValido(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= ANO_MIN && value <= ANO_MAX;
}

/** Legado sem campo → 2026. Valores inválidos também caem no default. */
export function resolveAnoBaseTaf(value?: number | null): number {
  if (!isAnoBaseTafValido(value)) return ANO_BASE_TAF_DEFAULT;
  return Math.trunc(value);
}

/**
 * Inventário do motor de notas baseline (não alterar nestas etapas sem testes).
 * Usado como checklist de segurança na migração Rev. 2.
 */
export const BASELINE_MOTOR_NOTAS_ARQUIVOS = [
  'src/taf/corrida2400Nota.ts',
  'src/taf/armadaCorrida2400Tabelas.ts',
  'src/taf/caminhada4800Nota.ts',
  'src/taf/natacaoNota.ts',
  'src/taf/armadaNatacao50Tabelas.ts',
  'src/taf/natacao100Nota.ts',
  'src/taf/corrida3200Nota.ts',
  'src/taf/fnRepeticoesNota.ts',
  'src/taf/abdominalPranchaNota.ts',
  'src/taf/abdominalPranchaArmadaNota.ts',
  'src/taf/fnFaixaEtaria.ts',
  'src/data/normasData.ts',
] as const;

export function rotuloNormaCgcfn108(): string {
  return `CGCFN-108 · ${CGCFN_108_REVISAO}ª Revisão (${CGCFN_108_ANO_PUBLICACAO})`;
}

export function rotuloAnoBaseVigenteNoApp(anoBase?: number | null): string {
  return `Ano-base no app: ${resolveAnoBaseTaf(anoBase)}`;
}
