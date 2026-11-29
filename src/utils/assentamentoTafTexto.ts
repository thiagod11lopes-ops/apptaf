/**
 * Textos de assentamento do TAF-a (CGCFN-108 Rev. 2 §5.2.10–5.2.12).
 * Geração para cópia/export — não altera notas.
 */

import type { ResultadoTafLinha } from './resultadoTafCadastro';
import { isNotaReprovacaoTexto } from './notaReprovacaoTexto';
import { modalidadeCorridaCaminhadaVigente } from './corridaCaminhadaExcludente';

export type ResultadoFinalAssentamento = 'APR' | 'REP';

function limparNota(nota: string | undefined): string {
  const t = (nota ?? '').trim();
  if (!t || t === '—') return '';
  if (isNotaReprovacaoTexto(t)) return 'REP';
  return t;
}

function pontosOuTraco(nota: string | undefined): string {
  const n = limparNota(nota);
  return n || '______';
}

function dataAplicacaoPreferencial(item: ResultadoTafLinha, modo: 'armada' | 'cfn'): string {
  if (modo === 'cfn') {
    return (
      item.dataTafCorrida ||
      item.dataTafNatacao ||
      item.dataTafAbdominalPrancha ||
      item.dataTafAbdominalRemador ||
      item.dataTafFlexaoBarra ||
      item.dataTafFlexaoSolo ||
      item.dataTafPermanencia ||
      '____/____/____'
    );
  }
  return (
    item.dataTafCorrida ||
    item.dataTafCaminhada ||
    item.dataTafNatacao450 ||
    item.dataTafNatacao ||
    item.dataTafPermanencia ||
    item.dataTafAbdominalPrancha ||
    '____/____/____'
  );
}

function notaDistanciaArmada(item: ResultadoTafLinha): string {
  const vigente = modalidadeCorridaCaminhadaVigente(item);
  if (vigente === 'caminhada') return pontosOuTraco(item.notaCaminhada);
  if (vigente === 'natacao_450') return pontosOuTraco(item.notaNatacao450);
  if (vigente === 'corrida') return pontosOuTraco(item.notaCorrida);
  // Sem vigente: prefere o que existir.
  const c = limparNota(item.notaCorrida);
  if (c) return c;
  const m = limparNota(item.notaCaminhada);
  if (m) return m;
  const n = limparNota(item.notaNatacao450);
  if (n) return n;
  return '______';
}

function notaAbdominal(item: ResultadoTafLinha): string {
  const prancha = limparNota(item.notaAbdominalPrancha);
  if (prancha) return prancha;
  const remador = limparNota(item.notaAbdominalRemador);
  if (remador) return remador;
  return '______';
}

function somarPontos(notas: string[]): number | null {
  let total = 0;
  let qtd = 0;
  for (const n of notas) {
    const t = limparNota(n);
    if (!t || t === 'REP') continue;
    const v = parseInt(t, 10);
    if (!Number.isFinite(v)) continue;
    total += v;
    qtd += 1;
  }
  return qtd > 0 ? total : null;
}

export function resultadoFinalAprRep(opts: {
  notas: string[];
  statusTaf?: 'Completo' | 'Parcial';
}): ResultadoFinalAssentamento {
  const temRep = opts.notas.some((n) => {
    const t = limparNota(n);
    return t === 'REP' || isNotaReprovacaoTexto(n);
  });
  if (temRep) return 'REP';
  const numericas = opts.notas
    .map(limparNota)
    .filter((n) => n && n !== 'REP')
    .map((n) => parseInt(n, 10))
    .filter((v) => Number.isFinite(v));
  if (numericas.length === 0) return 'REP';
  if (numericas.some((v) => v < 50)) return 'REP';
  if (opts.statusTaf === 'Parcial') return 'REP';
  return 'APR';
}

/** §5.2.10 a) — militares exceto CFN. */
export function textoAssentamentoArmada(
  item: ResultadoTafLinha,
  opts?: { statusTaf?: 'Completo' | 'Parcial'; dataOverride?: string },
): string {
  const data = (opts?.dataOverride || '').trim() || dataAplicacaoPreferencial(item, 'armada');
  const natacao = pontosOuTraco(item.notaNatacao);
  const permanencia =
    item.situacaoPermanencia === 'Aprovado'
      ? '50'
      : item.situacaoPermanencia === 'Reprovado'
        ? 'REP'
        : '______';
  const abdominal = notaAbdominal(item);
  const distancia = notaDistanciaArmada(item);
  const notas = [natacao, permanencia, abdominal, distancia];
  const total = somarPontos(notas);
  const final = resultadoFinalAprRep({
    notas,
    statusTaf: opts?.statusTaf,
  });

  return [
    'DIVERSOS - TESTE DE AVALIAÇÃO FÍSICA ANUAL.',
    `Realizado em ${data}, obtendo os seguintes resultados:`,
    `Natação: ${natacao} pontos; Permanência dentro da água: ${permanencia} pontos;`,
    `Abdominal: ${abdominal} pontos; e Corrida/Caminhada: ${distancia} pontos.`,
    `Total: ${total != null ? String(total) : '________'} pontos.`,
    `Resultado final: ${final === 'APR' ? 'APROVADO (APR)' : 'REPROVADO (REP)'}.`,
  ].join('\n');
}

/** §5.2.10 b) — Fuzileiros Navais. */
export function textoAssentamentoCfn(
  item: ResultadoTafLinha,
  opts?: { statusTaf?: 'Completo' | 'Parcial'; dataOverride?: string },
): string {
  const data = (opts?.dataOverride || '').trim() || dataAplicacaoPreferencial(item, 'cfn');
  const corrida = pontosOuTraco(item.notaCorrida);
  const abdominal = notaAbdominal(item);
  const barra = pontosOuTraco(item.notaFlexaoBarra);
  const solo = pontosOuTraco(item.notaFlexaoSolo);
  const natacao = pontosOuTraco(item.notaNatacao);
  const permanencia =
    item.situacaoPermanencia === 'Aprovado'
      ? '50'
      : item.situacaoPermanencia === 'Reprovado'
        ? 'REP'
        : '______';
  const notas = [corrida, abdominal, barra, solo, natacao, permanencia];
  const final = resultadoFinalAprRep({
    notas,
    statusTaf: opts?.statusTaf,
  });

  return [
    'DIVERSOS - TESTE DE AVALIAÇÃO FÍSICA ANUAL.',
    `Realizado em ${data}, obtendo os seguintes resultados:`,
    `Corrida: ${corrida} pontos; Abdominal: ${abdominal} pontos; Flexão na barra: ${barra} pontos.`,
    `Flexão no solo: ${solo} pontos; Natação: ${natacao} pontos; e`,
    `Permanência dentro da água: ${permanencia} pontos.`,
    `Resultado final: ${final === 'APR' ? 'APROVADO (APR)' : 'REPROVADO (REP)'}.`,
  ].join('\n');
}

/** §5.2.12 — não realização. */
export function textoAssentamentoNaoRealizacao(ano: number | string, motivo: string): string {
  const m = (motivo || '').trim() || '______________________________';
  return [
    '"DIVERSOS" - TESTE DE AVALIAÇÃO FÍSICA ANUAL',
    `Não realizou o TAF-a relativo ao ano de ${ano} em virtude`,
    `de:${m}.`,
  ].join('\n');
}
