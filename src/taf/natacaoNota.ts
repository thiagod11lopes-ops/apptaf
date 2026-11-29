/**
 * Notas da prova de natação (50 m) — tabelas masculina e feminina.
 * Ano-base seleciona baseline 2026–2028 ou Anexo P (2029–2031).
 */

import { msParaSegundosProvaInteiros } from '../utils/formatRaceTime';
import { idadeFromDataNascimento } from '../utils/idadeFromDataNascimento';
import { resolveAnoBaseTaf } from './anoBaseTaf';
import { tabelaNatacao50PorAno } from './armadaNatacao50Tabelas';
import { formatSecToMmss, NOTAS_DESC_ARMADA } from './armadaLimitesHelpers';
import { parseTafPerformanceInput } from './tafTimeFormat';
import { textoNotaNatacao100FromCadastro } from './natacao100Nota';

const NOTAS_DESC = NOTAS_DESC_ARMADA;

export type FaixaEtariaNatacao = '18-30' | '31-40' | '41-49' | '50+';

/** F = tabela feminina; M ou indefinido = tabela masculina. */
export function sexoTabelaNatacao(sexo?: 'M' | 'F'): 'M' | 'F' {
  return sexo === 'F' ? 'F' : 'M';
}

/**
 * Faixa etária para natação 50 m.
 * Abaixo de 18 anos retorna null (sem nota na UI).
 */
export function faixaEtariaNatacao(idadeAnos: number): FaixaEtariaNatacao | null {
  if (idadeAnos < 18) return null;
  if (idadeAnos <= 30) return '18-30';
  if (idadeAnos <= 40) return '31-40';
  if (idadeAnos <= 49) return '41-49';
  return '50+';
}

function tabelaNatacao(
  sexo: 'M' | 'F' | undefined,
  anoBase?: number | null,
): Record<FaixaEtariaNatacao, readonly number[]> {
  return tabelaNatacao50PorAno(sexoTabelaNatacao(sexo), anoBase);
}

export type NotaNatacaoResult =
  | { kind: 'nota'; valor: (typeof NOTAS_DESC)[number] }
  | { kind: 'reprovado' }
  | { kind: 'fora_tabela' };

/**
 * Nota de natação a partir do tempo (ms), idade e sexo.
 */
export function notaNatacao(
  tempoMs: number,
  idadeAnos: number,
  sexo: 'M' | 'F' | undefined,
  anoBase?: number | null,
): NotaNatacaoResult {
  const faixa = faixaEtariaNatacao(idadeAnos);
  if (!faixa) return { kind: 'fora_tabela' };

  const sec = msParaSegundosProvaInteiros(tempoMs);
  if (!Number.isFinite(sec) || sec < 0) return { kind: 'reprovado' };

  const limites = tabelaNatacao(sexo, anoBase)[faixa];
  for (let i = 0; i < limites.length; i += 1) {
    if (sec <= limites[i]) {
      return { kind: 'nota', valor: NOTAS_DESC[i] };
    }
  }
  return { kind: 'reprovado' };
}

/**
 * Texto para UI / cadastro: "100" … "50", "REPROVADO", ou "—".
 */
export function textoNotaNatacao(
  tempoMs: number,
  idadeAnos: number | null,
  sexo: 'M' | 'F' | undefined,
  anoBase?: number | null,
): string {
  if (idadeAnos === null || !Number.isFinite(idadeAnos)) return '—';

  const r = notaNatacao(tempoMs, idadeAnos, sexo, anoBase);
  if (r.kind === 'fora_tabela') return '—';
  if (r.kind === 'reprovado') return 'REPROVADO';
  return String(r.valor);
}

/** Valor para gravar no cadastro (`undefined` quando não há nota). */
export function notaNatacaoParaPersistencia(notaTexto: string): string | undefined {
  const t = notaTexto.trim();
  return t === '' || t === '—' ? undefined : t;
}

/**
 * Recalcula nota de natação a partir de tempo + nascimento + sexo.
 * Quando `normaTaf === 'cfn'`, usa a tabela da natação 100 m (CFN) automaticamente.
 */
export function textoNotaNatacaoFromCadastro(input: {
  tempoNatacao?: string | null;
  dataNascimento?: string | null;
  sexo?: 'M' | 'F';
  normaTaf?: string | null;
  anoBaseTaf?: number | null;
  refDate?: Date;
}): string {
  if (input.normaTaf === 'cfn') {
    return textoNotaNatacao100FromCadastro(input);
  }
  const tempo = (input.tempoNatacao ?? '').trim();
  if (!tempo) return '—';
  const tempoMs = parseTafPerformanceInput('natacao', tempo);
  if (tempoMs == null) return '—';
  const idade = idadeFromDataNascimento((input.dataNascimento ?? '').trim(), input.refDate);
  return textoNotaNatacao(tempoMs, idade, input.sexo, resolveAnoBaseTaf(input.anoBaseTaf));
}

/** Tempo máximo (MM:SS) para atingir a nota mínima (50). */
export function tempoMaximoNota50Natacao(
  idadeAnos: number,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): string | null {
  const faixa = faixaEtariaNatacao(idadeAnos);
  if (!faixa) return null;
  const limites = tabelaNatacao(sexo, anoBase)[faixa];
  const sec = limites[limites.length - 1];
  if (sec == null || !Number.isFinite(sec)) return null;
  return formatSecToMmss(sec);
}

/** @deprecated Use `notaNatacao` / `textoNotaNatacao` */
export function notaNatacaoFeminina(tempoMs: number, idadeAnos: number): NotaNatacaoResult {
  return notaNatacao(tempoMs, idadeAnos, 'F');
}

/** @deprecated Use `textoNotaNatacao` */
export function textoNotaNatacaoFeminina(
  tempoMs: number,
  idadeAnos: number | null,
  sexo: 'M' | 'F' | undefined,
): string {
  return textoNotaNatacao(tempoMs, idadeAnos, sexo);
}
