/**
 * Notas da natação 450 m — Armada (Anexo P), alternativa à corrida.
 */

import { msParaSegundosProvaInteiros } from '../utils/formatRaceTime';
import { idadeFromDataNascimento } from '../utils/idadeFromDataNascimento';
import { resolveAnoBaseTaf } from './anoBaseTaf';
import { formatSecToMmss, NOTAS_DESC_ARMADA } from './armadaLimitesHelpers';
import { faixaEtariaNatacao450, tabelaNatacao450PorAno } from './armadaNatacao450Tabelas';
import { parseTafPerformanceInput } from './tafTimeFormat';

const NOTAS_DESC = NOTAS_DESC_ARMADA;

export type NotaNatacao450Result =
  | { kind: 'nota'; valor: (typeof NOTAS_DESC)[number] }
  | { kind: 'reprovado' }
  | { kind: 'fora_tabela' }
  | { kind: 'nao_aplicavel' };

export function notaNatacao450(
  tempoMs: number,
  idadeAnos: number,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): NotaNatacao450Result {
  const tabela = tabelaNatacao450PorAno(sexo === 'F' ? 'F' : 'M', anoBase);
  if (!tabela) return { kind: 'nao_aplicavel' };

  const faixa = faixaEtariaNatacao450(idadeAnos);
  if (!faixa) return { kind: 'fora_tabela' };

  const sec = msParaSegundosProvaInteiros(tempoMs);
  if (!Number.isFinite(sec) || sec < 0) return { kind: 'reprovado' };

  const limites = tabela[faixa];
  for (let i = 0; i < limites.length; i += 1) {
    if (sec <= limites[i]!) {
      return { kind: 'nota', valor: NOTAS_DESC[i] };
    }
  }
  return { kind: 'reprovado' };
}

export function textoNotaNatacao450(
  tempoMs: number,
  idadeAnos: number | null,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): string {
  if (idadeAnos === null || !Number.isFinite(idadeAnos)) return '—';
  const r = notaNatacao450(tempoMs, idadeAnos, sexo, anoBase);
  if (r.kind === 'nao_aplicavel' || r.kind === 'fora_tabela') return '—';
  if (r.kind === 'reprovado') return 'REPROVADO';
  return String(r.valor);
}

export function notaNatacao450ParaPersistencia(notaTexto: string): string | undefined {
  const t = notaTexto.trim();
  return t === '' || t === '—' ? undefined : t;
}

export function textoNotaNatacao450FromCadastro(input: {
  tempoNatacao450?: string | null;
  dataNascimento?: string | null;
  sexo?: 'M' | 'F';
  anoBaseTaf?: number | null;
  refDate?: Date;
}): string {
  const tempo = (input.tempoNatacao450 ?? '').trim();
  if (!tempo) return '—';
  const tempoMs = parseTafPerformanceInput('natacao', tempo);
  if (tempoMs == null) return '—';
  const idade = idadeFromDataNascimento((input.dataNascimento ?? '').trim(), input.refDate);
  return textoNotaNatacao450(tempoMs, idade, input.sexo, resolveAnoBaseTaf(input.anoBaseTaf));
}

export function tempoMaximoNota50Natacao450(
  idadeAnos: number,
  sexo?: 'M' | 'F',
  anoBase?: number | null,
): string | null {
  const tabela = tabelaNatacao450PorAno(sexo === 'F' ? 'F' : 'M', anoBase);
  if (!tabela) return null;
  const faixa = faixaEtariaNatacao450(idadeAnos);
  if (!faixa) return null;
  const sec = tabela[faixa][tabela[faixa].length - 1];
  if (sec == null || !Number.isFinite(sec)) return null;
  return formatSecToMmss(sec);
}
