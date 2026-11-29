/**
 * Exporta CSV/TXT dos Anexos D/E/F e assentamentos para Downloads.
 */

import {
  baixarArquivoParaDownloads,
  mensagemSucessoSalvarNaPasta,
  sanitizarNomeArquivo,
  SalvamentoCanceladoError,
} from './salvarArquivoNaPasta';
import { formatBrDateKey } from './backupNaming';
import {
  montarCsvAnexoD,
  montarCsvAnexoE,
  montarCsvAnexoF,
  montarTxtAssentamentos,
  resumoParaAnexoD,
  type AnexoDInputs,
} from './relatorioAnualTaf';
import type { ResultadoGeralItem } from './resultadoTafCadastro';
import type { CadastroItemPersist } from '../services/cadastrosIndexedDb';
import { resolveAnoBaseTaf } from '../taf/anoBaseTaf';

export type NormaRelatorioAnual = 'armada' | 'cfn';

async function salvarTexto(
  conteudo: string,
  nomeBase: string,
  extensao: 'csv' | 'txt',
): Promise<string> {
  const nome = sanitizarNomeArquivo(
    `${nomeBase}_${formatBrDateKey(new Date())}.${extensao}`,
    `.${extensao}`,
  );
  const mime =
    extensao === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
  try {
    await baixarArquivoParaDownloads(conteudo, nome, mime);
    return mensagemSucessoSalvarNaPasta(nome);
  } catch (e) {
    if (e instanceof SalvamentoCanceladoError) throw e;
    throw e instanceof Error ? e : new Error('Falha ao exportar relatório anual.');
  }
}

export async function exportarAnexoECsv(
  lista: ResultadoGeralItem[],
  opts?: {
    titularOm?: string;
    ano?: number;
    cadastros?: CadastroItemPersist[];
  },
): Promise<string> {
  const csv = montarCsvAnexoE(lista, opts);
  return salvarTexto(csv, 'Anexo_E_Relatorio_TAF_Armada', 'csv');
}

export async function exportarAnexoFCsv(
  lista: ResultadoGeralItem[],
  opts?: {
    titularOm?: string;
    ano?: number;
    cadastros?: CadastroItemPersist[];
  },
): Promise<string> {
  const csv = montarCsvAnexoF(lista, opts);
  return salvarTexto(csv, 'Anexo_F_Relatorio_TAF_CFN', 'csv');
}

export async function exportarAnexoDCsv(
  lista: ResultadoGeralItem[],
  opts?: Partial<AnexoDInputs> & { ano?: number },
): Promise<string> {
  const resumo = resumoParaAnexoD(lista);
  const ano = opts?.ano ?? resolveAnoBaseTaf(null);
  const csv = montarCsvAnexoD({
    ano,
    aptos: opts?.aptos ?? resumo.aptos,
    efetivoAplicacao: opts?.efetivoAplicacao ?? resumo.total,
    ...opts,
  });
  return salvarTexto(csv, 'Anexo_D_Relatorio_Estatistico_TAF', 'csv');
}

export async function exportarAssentamentosTxt(
  lista: ResultadoGeralItem[],
  norma: NormaRelatorioAnual,
): Promise<string> {
  const txt = montarTxtAssentamentos(lista, norma);
  const sufixo = norma === 'cfn' ? 'CFN' : 'Armada';
  return salvarTexto(txt, `Assentamentos_TAF_${sufixo}`, 'txt');
}

export async function exportarRelatorioAnualDaNorma(
  lista: ResultadoGeralItem[],
  norma: NormaRelatorioAnual,
  opts?: {
    titularOm?: string;
    ano?: number;
    cadastros?: CadastroItemPersist[];
  },
): Promise<string> {
  if (norma === 'cfn') return exportarAnexoFCsv(lista, opts);
  return exportarAnexoECsv(lista, opts);
}
