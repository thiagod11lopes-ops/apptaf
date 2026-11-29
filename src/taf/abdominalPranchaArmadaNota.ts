/**
 * Abdominal prancha isométrica — Armada (Anexo P §3), a partir de 2027.
 *
 * Etapa 2: tabelas e cálculo disponíveis; UI Armada libera na Etapa 3.
 * Diferente da prancha CFN alternativa 2026 (`abdominalPranchaNota.ts`).
 */

import { msParaSegundosProvaInteiros } from '../utils/formatRaceTime';
import { idadeFromDataNascimento } from '../utils/idadeFromDataNascimento';
import { parseTafPerformanceInput } from './tafTimeFormat';
import { formatSecToMmss, limitesTempoPorNota, NOTAS_DESC_ARMADA } from './armadaLimitesHelpers';
import { periodoPranchaArmada, type PeriodoPranchaArmada } from './armadaPeriodoAno';
type Faixa = '18-25' | '26-33' | '34-39' | '40-45' | '46-49' | '50+';

type Tabela = Record<Faixa, readonly number[]>;

function faixaEtariaPranchaArmada(idadeAnos: number): Faixa | null {
  if (idadeAnos < 18) return null;
  if (idadeAnos <= 25) return '18-25';
  if (idadeAnos <= 33) return '26-33';
  if (idadeAnos <= 39) return '34-39';
  if (idadeAnos <= 45) return '40-45';
  if (idadeAnos <= 49) return '46-49';
  return '50+';
}

function linha(
  t50: string,
  t60: string,
  t70: string,
  t80: string,
  t90: string,
  t100: string,
): readonly number[] {
  return limitesTempoPorNota(t50, t60, t70, t80, t90, t100);
}

const M_2027_2028: Tabela = {
  '18-25': linha('01:05', '01:26', '01:46', '02:07', '02:27', '02:48'),
  '26-33': linha('01:00', '01:21', '01:41', '02:01', '02:21', '02:41'),
  '34-39': linha('00:57', '01:17', '01:36', '01:56', '02:16', '02:35'),
  '40-45': linha('00:53', '01:12', '01:31', '01:50', '02:10', '02:30'),
  '46-49': linha('00:50', '01:09', '01:28', '01:47', '02:06', '02:26'),
  '50+': linha('00:47', '01:05', '01:24', '01:43', '02:01', '02:20'),
};

const M_2029_2030: Tabela = {
  '18-25': linha('01:07', '01:29', '01:50', '02:11', '02:32', '02:53'),
  '26-33': linha('01:02', '01:24', '01:44', '02:05', '02:25', '02:46'),
  '34-39': linha('00:59', '01:19', '01:39', '02:00', '02:20', '02:40'),
  '40-45': linha('00:55', '01:14', '01:34', '01:54', '02:14', '02:35'),
  '46-49': linha('00:52', '01:11', '01:31', '01:50', '02:10', '02:31'),
  '50+': linha('00:48', '01:07', '01:27', '01:46', '02:05', '02:24'),
};

const M_2031: Tabela = {
  '18-25': linha('01:10', '01:32', '01:54', '02:16', '02:38', '03:00'),
  '26-33': linha('01:05', '01:27', '01:48', '02:10', '02:31', '02:53'),
  '34-39': linha('01:01', '01:22', '01:43', '02:04', '02:25', '02:47'),
  '40-45': linha('00:57', '01:17', '01:38', '01:58', '02:19', '02:41'),
  '46-49': linha('00:54', '01:14', '01:34', '01:54', '02:15', '02:37'),
  '50+': linha('00:50', '01:10', '01:30', '01:50', '02:10', '02:30'),
};

const F_2027_2028: Tabela = {
  '18-25': linha('00:56', '01:16', '01:36', '01:56', '02:16', '02:36'),
  '26-33': linha('00:52', '01:11', '01:30', '01:49', '02:09', '02:30'),
  '34-39': linha('00:48', '01:06', '01:24', '01:44', '02:02', '02:25'),
  '40-45': linha('00:45', '01:02', '01:21', '01:38', '01:55', '02:19'),
  '46-49': linha('00:42', '00:59', '01:16', '01:32', '01:48', '02:15'),
  '50+': linha('00:38', '00:58', '01:16', '01:34', '01:52', '02:09'),
};

const F_2029_2030: Tabela = {
  '18-25': linha('00:58', '01:19', '01:40', '02:01', '02:22', '02:43'),
  '26-33': linha('00:54', '01:14', '01:34', '01:54', '02:14', '02:36'),
  '34-39': linha('00:50', '01:09', '01:28', '01:48', '02:07', '02:31'),
  '40-45': linha('00:47', '01:05', '01:24', '01:42', '02:00', '02:25'),
  '46-49': linha('00:44', '01:01', '01:19', '01:36', '01:53', '02:21'),
  '50+': linha('00:40', '01:00', '01:19', '01:38', '01:57', '02:14'),
};

const F_2031: Tabela = {
  '18-25': linha('01:00', '01:22', '01:44', '02:06', '02:28', '02:50'),
  '26-33': linha('00:56', '01:17', '01:38', '01:59', '02:20', '02:43'),
  '34-39': linha('00:52', '01:12', '01:32', '01:52', '02:12', '02:37'),
  '40-45': linha('00:49', '01:08', '01:27', '01:46', '02:05', '02:31'),
  '46-49': linha('00:46', '01:04', '01:22', '01:40', '01:58', '02:27'),
  '50+': linha('00:42', '01:02', '01:22', '01:42', '02:02', '02:20'),
};

const M_BY: Record<PeriodoPranchaArmada, Tabela> = {
  '2027-2028': M_2027_2028,
  '2029-2030': M_2029_2030,
  '2031+': M_2031,
};

const F_BY: Record<PeriodoPranchaArmada, Tabela> = {
  '2027-2028': F_2027_2028,
  '2029-2030': F_2029_2030,
  '2031+': F_2031,
};

export type NotaPranchaArmadaResult =
  | { kind: 'nota'; valor: (typeof NOTAS_DESC_ARMADA)[number] }
  | { kind: 'reprovado' }
  | { kind: 'fora_tabela' }
  | { kind: 'nao_aplicavel' };

export function notaAbdominalPranchaArmada(
  tempoMs: number,
  idadeAnos: number,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): NotaPranchaArmadaResult {
  const periodo = periodoPranchaArmada(anoBase);
  if (!periodo) return { kind: 'nao_aplicavel' };

  const faixa = faixaEtariaPranchaArmada(idadeAnos);
  if (!faixa) return { kind: 'fora_tabela' };

  const sec = msParaSegundosProvaInteiros(tempoMs);
  if (!Number.isFinite(sec) || sec < 0) return { kind: 'reprovado' };

  const tabela = (sexo === 'F' ? F_BY : M_BY)[periodo];
  const limites = tabela[faixa];
  for (let i = 0; i < limites.length; i += 1) {
    if (sec >= limites[i]!) {
      return { kind: 'nota', valor: NOTAS_DESC_ARMADA[i] };
    }
  }
  return { kind: 'reprovado' };
}

export function textoNotaAbdominalPranchaArmada(
  tempoMs: number,
  idadeAnos: number | null,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): string {
  if (idadeAnos === null || !Number.isFinite(idadeAnos)) return '—';
  const r = notaAbdominalPranchaArmada(tempoMs, idadeAnos, sexo, anoBase);
  if (r.kind === 'nao_aplicavel' || r.kind === 'fora_tabela') return '—';
  if (r.kind === 'reprovado') return 'REPROVADO';
  return String(r.valor);
}

export function textoNotaAbdominalPranchaArmadaFromCadastro(input: {
  tempoAbdominalPrancha?: string | null;
  dataNascimento?: string | null;
  sexo?: 'M' | 'F';
  anoBaseTaf?: number | null;
  refDate?: Date;
}): string {
  const tempo = (input.tempoAbdominalPrancha ?? '').trim();
  if (!tempo) return '—';
  const tempoMs = parseTafPerformanceInput('natacao', tempo);
  if (tempoMs == null) return '—';
  const idade = idadeFromDataNascimento((input.dataNascimento ?? '').trim(), input.refDate);
  return textoNotaAbdominalPranchaArmada(tempoMs, idade, input.sexo, input.anoBaseTaf);
}

export function tempoMinimoNota50PranchaArmada(
  idadeAnos: number,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): string | null {
  const periodo = periodoPranchaArmada(anoBase);
  if (!periodo) return null;
  const faixa = faixaEtariaPranchaArmada(idadeAnos);
  if (!faixa) return null;
  const tabela = (sexo === 'F' ? F_BY : M_BY)[periodo];
  const sec = tabela[faixa][tabela[faixa].length - 1];
  if (sec == null || !Number.isFinite(sec)) return null;
  return formatSecToMmss(sec);
}
