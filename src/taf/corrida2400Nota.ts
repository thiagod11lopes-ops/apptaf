/**
 * Notas da prova de corrida (2400 m) — tabelas feminina e masculina.
 * Ano-base seleciona baseline 2026 ou Anexo P (2027–2031).
 */

import { tempoStringParaMsProva } from '../utils/calcularIdade';
import { msParaSegundosProvaInteiros } from '../utils/formatRaceTime';
import { idadeFromDataNascimento } from '../utils/idadeFromDataNascimento';
import { resolveAnoBaseTaf } from './anoBaseTaf';
import { tabelaCorrida2400PorAno } from './armadaCorrida2400Tabelas';
import { formatSecToMmss, NOTAS_DESC_ARMADA } from './armadaLimitesHelpers';
import { textoNotaCorrida3200FromCadastro } from './corrida3200Nota';

const NOTAS_DESC = NOTAS_DESC_ARMADA;

export type FaixaEtariaCorrida2400 =
  | '18-25'
  | '26-33'
  | '34-39'
  | '40-45'
  | '46-49'
  | '50+';

/** F = tabela feminina; M ou indefinido = tabela masculina (padrão do cadastro). */
export function sexoTabelaCorrida2400(sexo?: 'M' | 'F'): 'M' | 'F' {
  return sexo === 'F' ? 'F' : 'M';
}

function tabelaCorrida2400(
  sexo: 'M' | 'F' | undefined,
  anoBase?: number | null,
): Record<FaixaEtariaCorrida2400, readonly number[]> {
  return tabelaCorrida2400PorAno(sexoTabelaCorrida2400(sexo), anoBase);
}

/** @deprecated Use faixaEtariaCorrida2400 */
export function faixaEtariaCorridaMasculina(idadeAnos: number): FaixaEtariaCorrida2400 | null {
  return faixaEtariaCorrida2400(idadeAnos);
}

/**
 * Faixa etária para tabelas de corrida 2400 m (mesmas faixas em M e F).
 * 18–25, 26–33, 34–39, 40–45, 46–49, 50 anos ou mais.
 * Abaixo de 18 anos retorna null (sem nota na UI).
 */
export function faixaEtariaCorrida2400(idadeAnos: number): FaixaEtariaCorrida2400 | null {
  if (idadeAnos < 18) return null;
  if (idadeAnos <= 25) return '18-25';
  if (idadeAnos <= 33) return '26-33';
  if (idadeAnos <= 39) return '34-39';
  if (idadeAnos <= 45) return '40-45';
  if (idadeAnos <= 49) return '46-49';
  return '50+';
}

export type NotaCorrida2400Result =
  | { kind: 'nota'; valor: (typeof NOTAS_DESC)[number] }
  | { kind: 'reprovado' }
  | { kind: 'fora_tabela' };

/** @deprecated Use notaCorrida2400 */
export type NotaCorridaMasculinaResult = NotaCorrida2400Result;

/**
 * Calcula a nota (50–100) ou reprovação (tempo acima do limite da nota 50).
 * `sexo`: F = tabela feminina; M ou indefinido = tabela masculina.
 */
export function notaCorrida2400(
  tempoMs: number,
  idadeAnos: number,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): NotaCorrida2400Result {
  const faixa = faixaEtariaCorrida2400(idadeAnos);
  if (!faixa) return { kind: 'fora_tabela' };

  const sec = msParaSegundosProvaInteiros(tempoMs);
  if (!Number.isFinite(sec) || sec < 0) return { kind: 'reprovado' };

  const limites = tabelaCorrida2400(sexo, anoBase)[faixa];
  for (let i = 0; i < limites.length; i += 1) {
    if (sec <= limites[i]) {
      return { kind: 'nota', valor: NOTAS_DESC[i] };
    }
  }
  return { kind: 'reprovado' };
}

/** @deprecated Use notaCorrida2400 com sexo M */
export function notaCorrida2400Masculino(tempoMs: number, idadeAnos: number): NotaCorrida2400Result {
  return notaCorrida2400(tempoMs, idadeAnos, 'M');
}

/**
 * Texto para UI / cadastro: "100" … "50", "REPROVADO", ou "—" (idade inválida / abaixo de 18).
 */
export function textoNotaCorrida(
  tempoMs: number,
  idadeAnos: number | null,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): string {
  if (idadeAnos === null || !Number.isFinite(idadeAnos)) return '—';

  const r = notaCorrida2400(tempoMs, idadeAnos, sexoTabelaCorrida2400(sexo), anoBase);
  if (r.kind === 'fora_tabela') return '—';
  if (r.kind === 'reprovado') return 'REPROVADO';
  return String(r.valor);
}

/** Valor para gravar no cadastro (`undefined` quando não há nota). */
export function notaCorridaParaPersistencia(notaTexto: string): string | undefined {
  const t = notaTexto.trim();
  return t === '' || t === '—' ? undefined : t;
}

/**
 * Nota de corrida a partir dos dados do cadastro (fonte única da regra TAF).
 * Sempre recalcula a partir de tempo + nascimento + sexo — não usa `notaCorrida` salva.
 * Quando `normaTaf === 'cfn'`, usa a tabela da corrida 3200 m (CFN) automaticamente.
 */
export function textoNotaCorridaFromCadastro(input: {
  tempoCorrida?: string | null;
  dataNascimento?: string | null;
  sexo?: 'M' | 'F';
  normaTaf?: string | null;
  anoBaseTaf?: number | null;
  refDate?: Date;
}): string {
  if (input.normaTaf === 'cfn') {
    return textoNotaCorrida3200FromCadastro(input);
  }
  const tempo = (input.tempoCorrida ?? '').trim();
  if (!tempo) return '—';
  const tempoMs = tempoStringParaMsProva(tempo);
  if (tempoMs == null) return '—';
  const idade = idadeFromDataNascimento((input.dataNascimento ?? '').trim(), input.refDate);
  return textoNotaCorrida(tempoMs, idade, input.sexo, resolveAnoBaseTaf(input.anoBaseTaf));
}

/** @deprecated Use textoNotaCorrida */
export function textoNotaCorridaMasculina(
  tempoMs: number,
  idadeAnos: number | null,
  sexo?: 'M' | 'F',
): string {
  return textoNotaCorrida(tempoMs, idadeAnos, sexo);
}

/** Tempo máximo (MM:SS) para atingir a nota mínima (50). */
export function tempoMaximoNota50Corrida2400(
  idadeAnos: number,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): string | null {
  const faixa = faixaEtariaCorrida2400(idadeAnos);
  if (!faixa) return null;
  const limites = tabelaCorrida2400(sexo, anoBase)[faixa];
  const sec = limites[limites.length - 1];
  if (sec == null || !Number.isFinite(sec)) return null;
  return formatSecToMmss(sec);
}
