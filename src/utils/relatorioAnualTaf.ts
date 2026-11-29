/**
 * Relatórios anuais TAF-a — Anexos D / E / F (CGCFN-108 Rev. 2).
 * Export CSV útil para a OM; não altera notas.
 */

import type { ResultadoGeralItem, ResultadoTafLinha } from './resultadoTafCadastro';
import { modalidadeCorridaCaminhadaVigente } from './corridaCaminhadaExcludente';
import { isNotaReprovacaoTexto } from './notaReprovacaoTexto';
import { idadeFromDataNascimento } from './idadeFromDataNascimento';
import type { CadastroItemPersist } from '../services/cadastrosIndexedDb';
import {
  resultadoFinalAprRep,
  textoAssentamentoArmada,
  textoAssentamentoCfn,
} from './assentamentoTafTexto';

function csvEscape(cell: string): string {
  const t = String(cell ?? '');
  if (/[",;\n\r]/.test(t)) return `"${t.replace(/"/g, '""')}"`;
  return t;
}

export function csvFromRows(rows: string[][], sep = ';'): string {
  return rows.map((r) => r.map(csvEscape).join(sep)).join('\n');
}

function notaOuVazio(nota: string | undefined): string {
  const t = (nota ?? '').trim();
  if (!t || t === '—') return '';
  return t;
}

function notaDistanciaAnexoE(item: ResultadoTafLinha): {
  corrida: string;
  caminhadaOu450: string;
} {
  const vigente = modalidadeCorridaCaminhadaVigente(item);
  if (vigente === 'caminhada') {
    return { corrida: '', caminhadaOu450: notaOuVazio(item.notaCaminhada) };
  }
  if (vigente === 'natacao_450') {
    return { corrida: '', caminhadaOu450: notaOuVazio(item.notaNatacao450) };
  }
  if (vigente === 'corrida') {
    return { corrida: notaOuVazio(item.notaCorrida), caminhadaOu450: '' };
  }
  return {
    corrida: notaOuVazio(item.notaCorrida),
    caminhadaOu450:
      notaOuVazio(item.notaCaminhada) || notaOuVazio(item.notaNatacao450) || '',
  };
}

function notaPermanenciaPontos(item: ResultadoTafLinha): string {
  if (item.situacaoPermanencia === 'Aprovado') return '50';
  if (item.situacaoPermanencia === 'Reprovado') return 'REPROVADO';
  return '';
}

function notaAbdominal(item: ResultadoTafLinha): string {
  return (
    notaOuVazio(item.notaAbdominalPrancha) ||
    notaOuVazio(item.notaAbdominalRemador) ||
    ''
  );
}

function totalPontosNumericos(notas: string[]): string {
  let total = 0;
  let qtd = 0;
  for (const n of notas) {
    const t = (n || '').trim();
    if (!t || isNotaReprovacaoTexto(t)) continue;
    const v = parseInt(t, 10);
    if (!Number.isFinite(v)) continue;
    total += v;
    qtd += 1;
  }
  return qtd > 0 ? String(total) : '';
}

function aprOuRep(item: ResultadoGeralItem, notas: string[]): string {
  const final = resultadoFinalAprRep({
    notas,
    statusTaf: item.statusTaf,
  });
  return final === 'APR' ? 'APROVADO' : 'REPROVADO';
}

export type AnexoDInputs = {
  titularOm?: string;
  ano: number;
  inicioTfm?: string;
  efetivoInicio?: number | string;
  participantesInicio?: number | string;
  dispensadosInicio?: number | string;
  aplicacaoInicio?: string;
  aplicacaoFim?: string;
  efetivoAplicacao?: number | string;
  dispensadosAplicacao?: number | string;
  aptos?: number | string;
  dificuldadesTfm?: string;
  dificuldadesTaf?: string;
  dataAssinatura?: string;
};

/** Anexo D — relatório estatístico (campos livres + totais). */
export function montarCsvAnexoD(input: AnexoDInputs): string {
  const rows: string[][] = [
    ['ANEXO D — RELATÓRIO ESTATÍSTICO DO TAF-a'],
    ['Titular da OM', input.titularOm ?? ''],
    ['Ano', String(input.ano)],
    ['I - Início do Programa de TFM (Fase de Adaptação)', input.inicioTfm ?? ''],
    ['II - Efetivo da OM (nessa ocasião)', String(input.efetivoInicio ?? '')],
    ['III - Número de participantes no início do Programa', String(input.participantesInicio ?? '')],
    ['IV - Militares dispensados por motivo de saúde', String(input.dispensadosInicio ?? '')],
    ['V - Aplicação do TAF-a (início)', input.aplicacaoInicio ?? ''],
    ['V - Aplicação do TAF-a (fim)', input.aplicacaoFim ?? ''],
    ['VI - Efetivo da OM (nessa ocasião)', String(input.efetivoAplicacao ?? '')],
    ['VII - Militares dispensados por motivo de saúde', String(input.dispensadosAplicacao ?? '')],
    ['VIII - Militares considerados aptos no TAF-a', String(input.aptos ?? '')],
    ['IX - Principais dificuldades para a realização do TFM', input.dificuldadesTfm ?? ''],
    ['X - Principais dificuldades para a realização do TAF-a', input.dificuldadesTaf ?? ''],
    ['Data', input.dataAssinatura ?? ''],
  ];
  return csvFromRows(rows);
}

/** Anexo E — relatório Armada (linha por militar). */
export function montarCsvAnexoE(
  lista: ResultadoGeralItem[],
  opts?: {
    titularOm?: string;
    ano?: number;
    cadastros?: CadastroItemPersist[];
  },
): string {
  const header = [
    'POSTO/GRAD',
    'NIP',
    'NOME',
    'IDADE',
    'NATAÇÃO',
    'PERMANÊNCIA',
    'CORRIDA',
    'ABDOMINAL',
    'CAMINHADA ou NATAÇÃO 450m',
    'TOTAL DE PONTOS',
    'APROVADO OU REPROVADO',
  ];
  const byId = new Map((opts?.cadastros ?? []).map((c) => [c.id, c]));
  const rows: string[][] = [
    ['ANEXO E — RELATÓRIO DE TAF-a'],
    ['Titular da OM', opts?.titularOm ?? ''],
    ['Ano', opts?.ano != null ? String(opts.ano) : ''],
    [],
    header,
  ];

  for (const item of lista) {
    const cad = byId.get(item.id);
    const idade =
      cad?.dataNascimento != null
        ? idadeFromDataNascimento(cad.dataNascimento)
        : null;
    const dist = notaDistanciaAnexoE(item);
    const natacao = notaOuVazio(item.notaNatacao);
    const permanencia = notaPermanenciaPontos(item);
    const abdominal = notaAbdominal(item);
    const notas = [natacao, permanencia, dist.corrida || dist.caminhadaOu450, abdominal];
    rows.push([
      item.postoGrad || '',
      item.nip || '',
      item.nome || '',
      idade != null ? String(idade) : '',
      natacao,
      permanencia,
      dist.corrida,
      abdominal,
      dist.caminhadaOu450,
      totalPontosNumericos(notas),
      aprOuRep(item, notas),
    ]);
  }
  return csvFromRows(rows);
}

/** Anexo F — relatório CFN (linha por militar). */
export function montarCsvAnexoF(
  lista: ResultadoGeralItem[],
  opts?: {
    titularOm?: string;
    ano?: number;
    cadastros?: CadastroItemPersist[];
  },
): string {
  const header = [
    'POSTO/GRAD',
    'NIP',
    'NOME',
    'IDADE',
    'PERMANÊNCIA',
    'NATAÇÃO',
    'FLEXÃO BARRA',
    'FLEXÃO SOLO',
    'ABDOMINAL',
    'CORRIDA',
    'TOTAL DE PONTOS',
    'APROVADO OU REPROVADO',
  ];
  const byId = new Map((opts?.cadastros ?? []).map((c) => [c.id, c]));
  const rows: string[][] = [
    ['ANEXO F — RELATÓRIO DE TAF-a PARA OS MILITARES FUZILEIROS NAVAIS'],
    ['Titular da OM', opts?.titularOm ?? ''],
    ['Ano', opts?.ano != null ? String(opts.ano) : ''],
    [],
    header,
  ];

  for (const item of lista) {
    const cad = byId.get(item.id);
    const idade =
      cad?.dataNascimento != null
        ? idadeFromDataNascimento(cad.dataNascimento)
        : null;
    const permanencia = notaPermanenciaPontos(item);
    const natacao = notaOuVazio(item.notaNatacao);
    const barra = notaOuVazio(item.notaFlexaoBarra);
    const solo = notaOuVazio(item.notaFlexaoSolo);
    const abdominal = notaAbdominal(item);
    const corrida = notaOuVazio(item.notaCorrida);
    const notas = [permanencia, natacao, barra, solo, abdominal, corrida];
    rows.push([
      item.postoGrad || '',
      item.nip || '',
      item.nome || '',
      idade != null ? String(idade) : '',
      permanencia,
      natacao,
      barra,
      solo,
      abdominal,
      corrida,
      totalPontosNumericos(notas),
      aprOuRep(item, notas),
    ]);
  }
  return csvFromRows(rows);
}

/** Pacote de assentamentos (.txt) — um bloco por militar. */
export function montarTxtAssentamentos(
  lista: ResultadoGeralItem[],
  norma: 'armada' | 'cfn',
): string {
  const blocos = lista.map((item) => {
    const cab = `${item.postoGrad || '—'} · ${item.nip || '—'} · ${item.nome || '—'}`;
    const corpo =
      norma === 'cfn'
        ? textoAssentamentoCfn(item, { statusTaf: item.statusTaf })
        : textoAssentamentoArmada(item, { statusTaf: item.statusTaf });
    return `${cab}\n${corpo}`;
  });
  return blocos.join('\n\n----------\n\n');
}

/** Totais úteis para pré-preencher Anexo D a partir do Resultado Geral. */
export function resumoParaAnexoD(lista: ResultadoGeralItem[]): {
  aptos: number;
  total: number;
  reprovados: number;
  parciais: number;
} {
  let aptos = 0;
  let reprovados = 0;
  let parciais = 0;
  for (const item of lista) {
    if (item.statusTaf === 'Parcial') {
      parciais += 1;
      continue;
    }
    const notasArmada = [
      item.notaNatacao,
      item.situacaoPermanencia === 'Aprovado' ? '50' : '',
      notaAbdominal(item),
      notaDistanciaAnexoE(item).corrida || notaDistanciaAnexoE(item).caminhadaOu450,
    ];
    const notasCfn = [
      item.notaCorrida,
      notaAbdominal(item),
      item.notaFlexaoBarra,
      item.notaFlexaoSolo,
      item.notaNatacao,
      item.situacaoPermanencia === 'Aprovado' ? '50' : '',
    ];
    // Heurística: se tem flexão, trata como CFN.
    const temCfn =
      !!notaOuVazio(item.notaFlexaoBarra) ||
      !!notaOuVazio(item.notaFlexaoSolo) ||
      !!notaOuVazio(item.notaAbdominalRemador);
    const final = resultadoFinalAprRep({
      notas: temCfn ? notasCfn : notasArmada,
      statusTaf: item.statusTaf,
    });
    if (final === 'APR') aptos += 1;
    else reprovados += 1;
  }
  return { aptos, total: lista.length, reprovados, parciais };
}
