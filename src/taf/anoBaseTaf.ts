/**
 * Norma CGCFN-108 e ano-base do motor de notas.
 *
 * UI: o aplicador escolhe a **revisão** (Rev. 2 ou anterior).
 * Com Rev. 2, o ano-base é o **ano civil automático** da aplicação
 * (regras transitórias 2026 / 2027 / ≥2028).
 */

/** Ano-base padrão do app (baseline Rev. 2). */
export const ANO_BASE_TAF_DEFAULT = 2026 as const;

/**
 * Ano-base usado quando a norma selecionada é a revisão anterior à Rev. 2.
 * Mapeia para motor pré-Anexo P progressivo / CFN com remador (matriz ≤2026).
 */
export const ANO_BASE_REVISAO_ANTERIOR = 2025 as const;

/**
 * Primeiro ano-base da Rev. 2 em que a prancha isométrica é padrão
 * (Armada Anexo P e CFN §5.5.2 f). Antes disso (2026) a Rev. 2 ainda é transitória
 * com remador CFN — o seletor de norma “2ª Revisão” usa no mínimo este ano para
 * expor prancha / natação 450 m com tabelas válidas.
 */
export const ANO_BASE_REV2_PRANCHA = 2027 as const;

/** Revisão normativa de referência (documento oficial Rev. 2). */
export const CGCFN_108_REVISAO = 2 as const;

/** Ano de publicação da 2ª revisão. */
export const CGCFN_108_ANO_PUBLICACAO = 2026 as const;

export type AnoBaseTaf = number;

/** Seleção profissional na UI do Aplicar TAF. */
export type NormaCgcfn108Selecao = 'rev2' | 'anterior';

export const NORMA_CGCFN108_META_KEY = 'taf:normaCgcfn108';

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

/** Ano civil da aplicação (TAF do ano corrente). */
export function anoCivilAplicacao(agora: Date = new Date()): number {
  const y = agora.getFullYear();
  return isAnoBaseTafValido(y) ? y : ANO_BASE_TAF_DEFAULT;
}

export function isNormaCgcfn108Selecao(value: unknown): value is NormaCgcfn108Selecao {
  return value === 'rev2' || value === 'anterior';
}

/**
 * Converte a norma escolhida no ano-base do motor.
 * Rev. 2 → ano civil automático, no mínimo {@link ANO_BASE_REV2_PRANCHA}
 * (prancha isométrica / Anexo P); anterior → motor legado (2025).
 */
export function resolveAnoBaseFromNorma(
  norma: NormaCgcfn108Selecao,
  agora: Date = new Date(),
): number {
  if (norma === 'anterior') return ANO_BASE_REVISAO_ANTERIOR;
  return Math.max(anoCivilAplicacao(agora), ANO_BASE_REV2_PRANCHA);
}

/** Infere a norma a partir de um ano-base já gravado (sessões/legado). */
export function inferNormaFromAnoBase(anoBase?: number | null): NormaCgcfn108Selecao {
  const a = resolveAnoBaseTaf(anoBase);
  return a < CGCFN_108_ANO_PUBLICACAO ? 'anterior' : 'rev2';
}

export function rotuloNormaCgcfn108Selecao(norma: NormaCgcfn108Selecao): string {
  if (norma === 'anterior') return 'CGCFN-108 · revisão anterior';
  return `CGCFN-108 · ${CGCFN_108_REVISAO}ª Revisão`;
}

export function rotuloNormaCgcfn108(): string {
  return `CGCFN-108 · ${CGCFN_108_REVISAO}ª Revisão (${CGCFN_108_ANO_PUBLICACAO})`;
}

export function rotuloAnoBaseVigenteNoApp(anoBase?: number | null): string {
  return `Ano-base no app: ${resolveAnoBaseTaf(anoBase)}`;
}

/** Texto auxiliar sob o seletor de norma. */
export function rotuloHintNormaSelecao(
  norma: NormaCgcfn108Selecao,
  anoBase?: number | null,
): string {
  if (norma === 'anterior') {
    return 'Revisão anterior: índices e provas do regime pré-2ª Revisão (sem Anexo P progressivo).';
  }
  const a = resolveAnoBaseTaf(anoBase ?? resolveAnoBaseFromNorma('rev2'));
  return `2ª Revisão · ano-base automático ${a} (prancha isométrica e Anexo P a partir de ${ANO_BASE_REV2_PRANCHA}).`;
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
