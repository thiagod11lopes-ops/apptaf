/**
 * Natação 450 m Armada — Anexo P §2.1–2.2 (alternativa à corrida, ≥2027).
 */

import { limitesTempoPorNota } from './armadaLimitesHelpers';
import { resolveAnoBaseTaf } from './anoBaseTaf';

type Faixa = '18-30' | '31-40' | '41-49' | '50+';
type Periodo = '2027-2028' | '2029-2030' | '2031+';
type Tabela = Record<Faixa, readonly number[]>;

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

function periodoNatacao450(anoBase?: number | null): Periodo | null {
  const a = resolveAnoBaseTaf(anoBase);
  if (a < 2027) return null;
  if (a <= 2028) return '2027-2028';
  if (a <= 2030) return '2029-2030';
  return '2031+';
}

const M_2027_2028: Tabela = {
  '18-30': linha('13:53', '12:42', '11:32', '10:21', '09:11', '08:00'),
  '31-40': linha('14:18', '13:09', '12:00', '10:50', '09:41', '08:32'),
  '41-49': linha('14:39', '13:31', '12:23', '11:14', '10:06', '08:58'),
  '50+': linha('14:49', '13:42', '12:34', '11:27', '10:19', '09:12'),
};

const M_2029_2030: Tabela = {
  '18-30': linha('13:29', '12:20', '11:12', '10:03', '08:55', '07:46'),
  '31-40': linha('13:53', '12:46', '11:39', '10:31', '09:24', '08:17'),
  '41-49': linha('14:13', '13:07', '12:01', '10:54', '09:48', '08:42'),
  '50+': linha('14:23', '13:18', '12:12', '11:07', '10:01', '08:56'),
};

const M_2031: Tabela = {
  '18-30': linha('12:58', '11:52', '10:46', '09:40', '08:34', '07:28'),
  '31-40': linha('13:21', '12:16', '11:12', '10:07', '09:03', '07:58'),
  '41-49': linha('13:40', '12:36', '11:33', '10:29', '09:26', '08:22'),
  '50+': linha('13:50', '12:47', '11:44', '10:41', '09:38', '08:35'),
};

const F_2027_2028: Tabela = {
  '18-30': linha('15:37', '14:23', '13:09', '11:56', '10:42', '09:28'),
  '31-40': linha('16:07', '14:54', '13:42', '12:29', '11:16', '10:04'),
  '41-49': linha('16:32', '15:20', '14:09', '12:57', '11:45', '10:33'),
  '50+': linha('16:58', '15:47', '14:37', '13:25', '12:14', '11:04'),
};

const F_2029_2030: Tabela = {
  '18-30': linha('15:10', '13:58', '12:46', '11:35', '10:23', '09:11'),
  '31-40': linha('15:39', '14:28', '13:18', '12:07', '10:56', '09:46'),
  '41-49': linha('16:03', '14:53', '13:44', '12:34', '11:24', '10:15'),
  '50+': linha('16:28', '15:19', '14:11', '13:02', '11:53', '10:45'),
};

const F_2031: Tabela = {
  '18-30': linha('14:35', '13:26', '12:17', '11:08', '09:59', '08:50'),
  '31-40': linha('15:03', '13:55', '12:47', '11:39', '10:31', '09:23'),
  '41-49': linha('15:26', '14:19', '13:12', '12:05', '10:58', '09:51'),
  '50+': linha('15:50', '14:44', '13:38', '12:32', '11:26', '10:20'),
};

const M_BY: Record<Periodo, Tabela> = {
  '2027-2028': M_2027_2028,
  '2029-2030': M_2029_2030,
  '2031+': M_2031,
};

const F_BY: Record<Periodo, Tabela> = {
  '2027-2028': F_2027_2028,
  '2029-2030': F_2029_2030,
  '2031+': F_2031,
};

export function faixaEtariaNatacao450(idadeAnos: number): Faixa | null {
  if (idadeAnos < 18) return null;
  if (idadeAnos <= 30) return '18-30';
  if (idadeAnos <= 40) return '31-40';
  if (idadeAnos <= 49) return '41-49';
  return '50+';
}

export function tabelaNatacao450PorAno(
  sexo: 'M' | 'F',
  anoBase?: number | null,
): Tabela | null {
  const periodo = periodoNatacao450(anoBase);
  if (!periodo) return null;
  return sexo === 'F' ? F_BY[periodo] : M_BY[periodo];
}
