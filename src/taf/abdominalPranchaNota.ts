/**
 * Abdominal prancha — Fuzileiros Navais (CGCFN-108 Rev. 2).
 *
 * - 2026: prancha frontal alternativa ao remador (§5.5.2 f 2026) — faixas 50–54 / 55–60.
 * - ≥2027: prancha isométrica padrão (§5.5.2 f) — faixa >50 unificada.
 * Quanto maior o tempo sustentado, melhor a nota.
 */

import { tempoStringParaSegundos } from '../utils/calcularIdade';
import { msParaSegundosProvaInteiros } from '../utils/formatRaceTime';
import { idadeFromDataNascimento } from '../utils/idadeFromDataNascimento';
import { textoNotaAbdominalPranchaArmada } from './abdominalPranchaArmadaNota';
import { usaTabelaPranchaArmada } from './armadaPeriodoAno';
import { usaTabelaPranchaCfnIsometrica } from './cfnMatrizProvas';
import {
  faixaEtariaFn,
  faixaEtariaFnUnificada,
  type FaixaEtariaFn,
  type FaixaEtariaFnUnificada,
} from './fnFaixaEtaria';
import { parseTafPerformanceInput } from './tafTimeFormat';
import { resolveAnoBaseTaf } from './anoBaseTaf';

const NOTAS_DESC = [100, 90, 80, 70, 60, 50] as const;

function mmssParaSegundos(mmss: string): number {
  const sec = tempoStringParaSegundos(mmss);
  if (sec == null) throw new Error(`Tempo inválido na norma de prancha: ${mmss}`);
  return sec;
}

function limitesPranchaPorNota(
  t50: string,
  t60: string,
  t70: string,
  t80: string,
  t90: string,
  t100: string,
): readonly number[] {
  return [t100, t90, t80, t70, t60, t50].map(mmssParaSegundos) as readonly number[];
}

/** Alternativa 2026 — masculino. */
const ALT_2026_M: Record<FaixaEtariaFn, readonly number[]> = {
  '18-25': limitesPranchaPorNota('2:15', '2:30', '2:45', '3:00', '3:15', '3:30'),
  '26-33': limitesPranchaPorNota('2:05', '2:20', '2:35', '2:50', '3:05', '3:20'),
  '34-39': limitesPranchaPorNota('1:55', '2:10', '2:25', '2:40', '2:55', '3:10'),
  '40-45': limitesPranchaPorNota('1:45', '2:00', '2:15', '2:30', '2:45', '3:00'),
  '46-49': limitesPranchaPorNota('1:35', '1:50', '2:05', '2:20', '2:35', '2:50'),
  '50-54': limitesPranchaPorNota('1:25', '1:40', '1:55', '2:10', '2:25', '2:40'),
  '55-60': limitesPranchaPorNota('1:15', '1:30', '1:45', '2:00', '2:15', '2:30'),
};

const ALT_2026_F: Record<FaixaEtariaFn, readonly number[]> = {
  '18-25': limitesPranchaPorNota('1:55', '2:10', '2:25', '2:40', '2:55', '3:10'),
  '26-33': limitesPranchaPorNota('1:45', '2:00', '2:15', '2:30', '2:45', '3:00'),
  '34-39': limitesPranchaPorNota('1:35', '1:50', '2:05', '2:20', '2:35', '2:50'),
  '40-45': limitesPranchaPorNota('1:25', '1:40', '1:55', '2:10', '2:25', '2:40'),
  '46-49': limitesPranchaPorNota('1:15', '1:30', '1:45', '2:00', '2:15', '2:30'),
  '50-54': limitesPranchaPorNota('1:05', '1:20', '1:35', '1:50', '2:05', '2:20'),
  '55-60': limitesPranchaPorNota('0:55', '1:10', '1:25', '1:40', '1:55', '2:10'),
};

/** Prancha isométrica CFN ≥2027 — masculino (§5.5.2 f). */
const ISO_2027_M: Record<FaixaEtariaFnUnificada, readonly number[]> = {
  '18-25': limitesPranchaPorNota('2:10', '2:20', '2:30', '2:40', '2:50', '3:00'),
  '26-33': limitesPranchaPorNota('2:00', '2:10', '2:20', '2:30', '2:40', '2:50'),
  '34-39': limitesPranchaPorNota('1:50', '2:00', '2:10', '2:20', '2:30', '2:40'),
  '40-45': limitesPranchaPorNota('1:40', '1:50', '2:00', '2:10', '2:20', '2:30'),
  '46-49': limitesPranchaPorNota('1:30', '1:40', '1:50', '2:00', '2:10', '2:20'),
  '50+': limitesPranchaPorNota('1:20', '1:30', '1:40', '1:50', '2:00', '2:10'),
};

const ISO_2027_F: Record<FaixaEtariaFnUnificada, readonly number[]> = {
  '18-25': limitesPranchaPorNota('1:40', '1:50', '2:00', '2:10', '2:20', '2:30'),
  '26-33': limitesPranchaPorNota('1:30', '1:40', '1:50', '2:00', '2:10', '2:20'),
  '34-39': limitesPranchaPorNota('1:20', '1:30', '1:40', '1:50', '2:00', '2:10'),
  '40-45': limitesPranchaPorNota('1:10', '1:20', '1:30', '1:40', '1:50', '2:00'),
  '46-49': limitesPranchaPorNota('1:00', '1:10', '1:20', '1:30', '1:40', '1:50'),
  '50+': limitesPranchaPorNota('0:50', '1:00', '1:10', '1:20', '1:30', '1:40'),
};

export type NotaAbdominalPranchaResult =
  | { kind: 'nota'; valor: (typeof NOTAS_DESC)[number] }
  | { kind: 'reprovado' }
  | { kind: 'fora_tabela' };

export function notaAbdominalPrancha(
  tempoMs: number,
  idadeAnos: number,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): NotaAbdominalPranchaResult {
  const sec = msParaSegundosProvaInteiros(tempoMs);
  if (!Number.isFinite(sec) || sec < 0) return { kind: 'reprovado' };

  if (usaTabelaPranchaCfnIsometrica(anoBase)) {
    const faixa = faixaEtariaFnUnificada(idadeAnos);
    if (!faixa) return { kind: 'fora_tabela' };
    const limites = (sexo === 'F' ? ISO_2027_F : ISO_2027_M)[faixa];
    for (let i = 0; i < limites.length; i += 1) {
      if (sec >= limites[i]!) {
        return { kind: 'nota', valor: NOTAS_DESC[i] };
      }
    }
    return { kind: 'reprovado' };
  }

  const faixa = faixaEtariaFn(idadeAnos);
  if (!faixa) return { kind: 'fora_tabela' };
  const limites = (sexo === 'F' ? ALT_2026_F : ALT_2026_M)[faixa];
  for (let i = 0; i < limites.length; i += 1) {
    if (sec >= limites[i]!) {
      return { kind: 'nota', valor: NOTAS_DESC[i] };
    }
  }
  return { kind: 'reprovado' };
}

export function textoNotaAbdominalPrancha(
  tempoMs: number,
  idadeAnos: number | null,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): string {
  if (idadeAnos === null || !Number.isFinite(idadeAnos)) return '—';
  const r = notaAbdominalPrancha(tempoMs, idadeAnos, sexo, anoBase);
  if (r.kind === 'fora_tabela') return '—';
  if (r.kind === 'reprovado') return 'REPROVADO';
  return String(r.valor);
}

export function notaAbdominalPranchaParaPersistencia(notaTexto: string): string | undefined {
  const t = notaTexto.trim();
  return t === '' || t === '—' ? undefined : t;
}

/** Tempo mínimo (nota 50) da tabela vigente. */
export function tempoMinimoNota50PranchaCfn(
  idadeAnos: number,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): string | null {
  if (usaTabelaPranchaCfnIsometrica(anoBase)) {
    const faixa = faixaEtariaFnUnificada(idadeAnos);
    if (!faixa) return null;
    const limites = (sexo === 'F' ? ISO_2027_F : ISO_2027_M)[faixa];
    const sec = limites[limites.length - 1];
    if (sec == null) return null;
    const mm = Math.floor(sec / 60);
    const ss = sec % 60;
    return `${mm}:${ss.toString().padStart(2, '0')}`;
  }
  const faixa = faixaEtariaFn(idadeAnos);
  if (!faixa) return null;
  const limites = (sexo === 'F' ? ALT_2026_F : ALT_2026_M)[faixa];
  const sec = limites[limites.length - 1];
  if (sec == null) return null;
  const mm = Math.floor(sec / 60);
  const ss = sec % 60;
  return `${mm}:${ss.toString().padStart(2, '0')}`;
}

export function textoNotaAbdominalPranchaFromCadastro(input: {
  tempoAbdominalPrancha?: string | null;
  dataNascimento?: string | null;
  sexo?: 'M' | 'F';
  normaTaf?: string | null;
  anoBaseTaf?: number | null;
  refDate?: Date;
}): string {
  const tempo = (input.tempoAbdominalPrancha ?? '').trim();
  if (!tempo) return '—';
  const tempoMs = parseTafPerformanceInput('natacao', tempo);
  if (tempoMs == null) return '—';
  const idade = idadeFromDataNascimento((input.dataNascimento ?? '').trim(), input.refDate);
  const modoNaval = input.normaTaf === 'cfn';
  const anoBase = resolveAnoBaseTaf(input.anoBaseTaf);
  if (usaTabelaPranchaArmada(modoNaval, anoBase)) {
    return textoNotaAbdominalPranchaArmada(tempoMs, idade, input.sexo, anoBase);
  }
  return textoNotaAbdominalPrancha(tempoMs, idade, input.sexo, anoBase);
}
