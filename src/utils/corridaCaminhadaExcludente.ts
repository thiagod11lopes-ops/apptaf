import type { CadastroItemPersist } from '../services/cadastrosIndexedDb';
import type { SessaoAplicacaoTaf } from '../services/resultadosAplicadosIndexedDb';
import type { ModalidadeDistanciaArmada, TipoProvaTAF } from '../taf/tafProvaTypes';
import { isModalidadeDistanciaArmada } from '../taf/tafProvaTypes';
import { buscarRegistroModalidadeNoHistorico, removerParticipanteModalidadeDoHistorico } from './registroModalidadeHistorico';
import type { ResultadoTafLinha } from './resultadoTafCadastro';
import {
  cadastroParaLinhaResultado,
  temAvaliacaoCorrida,
  temAvaliacaoCaminhada,
  temAvaliacaoNatacao450,
} from './resultadoTafCadastro';

export type ModalidadeExcludenteSubstituta = ModalidadeDistanciaArmada;

const MODALIDADES_DISTANCIA: readonly ModalidadeDistanciaArmada[] = [
  'corrida',
  'caminhada',
  'natacao_450',
];

function modalidadeConcluida(nota: string, situacao: string): boolean {
  const n = (nota || '').trim();
  if (n && n !== '—') return true;
  return situacao === 'Aprovado' || situacao === 'Reprovado';
}

function compareDataBr(a: string, b: string): number {
  const pa = a.trim().split('/').reverse().join('');
  const pb = b.trim().split('/').reverse().join('');
  return pa.localeCompare(pb);
}

function temRegistroModalidade(
  modalidade: ModalidadeExcludenteSubstituta,
  cadastro: CadastroItemPersist,
  nip: string,
  sessoes: SessaoAplicacaoTaf[],
  cadastros: CadastroItemPersist[],
): boolean {
  const noCadastro =
    modalidade === 'corrida'
      ? temAvaliacaoCorrida(cadastro)
      : modalidade === 'caminhada'
        ? temAvaliacaoCaminhada(cadastro)
        : temAvaliacaoNatacao450(cadastro);
  if (noCadastro) return true;
  return !!buscarRegistroModalidadeNoHistorico(nip, modalidade, cadastro, cadastros, sessoes);
}

/**
 * Detecta conflito entre modalidades de distância Armada
 * (corrida × caminhada × natação 450 m) ao confirmar NIP.
 * Considera cadastro e Histórico; não avisa ao repetir a modalidade já vigente.
 */
export function detectarConflitoCorridaCaminhada(
  prova: TipoProvaTAF | null,
  cadastro: CadastroItemPersist,
  nip: string,
  sessoes: SessaoAplicacaoTaf[],
  cadastros: CadastroItemPersist[],
  modoTafNaval: boolean,
): ModalidadeExcludenteSubstituta | null {
  if (modoTafNaval || !isModalidadeDistanciaArmada(prova)) return null;

  const opostas = MODALIDADES_DISTANCIA.filter((m) => m !== prova);
  const encontradas = opostas.filter((m) =>
    temRegistroModalidade(m, cadastro, nip, sessoes, cadastros),
  );
  if (encontradas.length === 0) return null;

  const temAtual = temRegistroModalidade(prova, cadastro, nip, sessoes, cadastros);
  if (temAtual) {
    const linha = cadastroParaLinhaResultado(cadastro);
    const vigente = modalidadeCorridaCaminhadaVigente(linha);
    if (vigente === prova) return null;
    if (vigente && vigente !== prova) return vigente;
  }

  const linha = cadastroParaLinhaResultado(cadastro);
  const vigente = modalidadeCorridaCaminhadaVigente(linha);
  if (vigente && vigente !== prova && encontradas.includes(vigente)) return vigente;
  return encontradas[0] ?? null;
}

/** @deprecated Use {@link detectarConflitoCorridaCaminhada} com sessões do Histórico. */
export function avisoModalidadeExcludente(
  prova: TipoProvaTAF | null,
  cadastro: CadastroItemPersist,
  modoTafNaval: boolean,
): ModalidadeExcludenteSubstituta | null {
  if (modoTafNaval || !prova || !isModalidadeDistanciaArmada(prova)) return null;
  if (prova === 'corrida') {
    if (temAvaliacaoCaminhada(cadastro)) return 'caminhada';
    if (temAvaliacaoNatacao450(cadastro)) return 'natacao_450';
  }
  if (prova === 'caminhada') {
    if (temAvaliacaoCorrida(cadastro)) return 'corrida';
    if (temAvaliacaoNatacao450(cadastro)) return 'natacao_450';
  }
  if (prova === 'natacao_450') {
    if (temAvaliacaoCorrida(cadastro)) return 'corrida';
    if (temAvaliacaoCaminhada(cadastro)) return 'caminhada';
  }
  return null;
}

export function labelModalidadeExcludente(modalidade: ModalidadeExcludenteSubstituta): string {
  if (modalidade === 'corrida') return 'Corrida 2.400 m';
  if (modalidade === 'caminhada') return 'Caminhada 4.800 m';
  return 'Natação 450 m';
}

type LinhaCorridaCaminhada = Pick<
  ResultadoTafLinha,
  | 'notaCorrida'
  | 'situacaoCorrida'
  | 'notaCaminhada'
  | 'situacaoCaminhada'
  | 'notaNatacao450'
  | 'situacaoNatacao450'
  | 'dataTafCorrida'
  | 'dataTafCaminhada'
  | 'dataTafNatacao450'
  | 'modalidadeDistanciaAtiva'
  | 'corridaRegistradaEm'
  | 'caminhadaRegistradaEm'
  | 'natacao450RegistradaEm'
>;

/** Qual modalidade de distância prevalece na linha de resultados. */
export function modalidadeCorridaCaminhadaVigente(
  item: LinhaCorridaCaminhada,
): ModalidadeDistanciaArmada | null {
  const temCorrida = modalidadeConcluida(item.notaCorrida, item.situacaoCorrida);
  const temCaminhada = modalidadeConcluida(item.notaCaminhada, item.situacaoCaminhada);
  const temNatacao450 = modalidadeConcluida(
    item.notaNatacao450 ?? '',
    item.situacaoNatacao450 ?? '',
  );

  const presentes: ModalidadeDistanciaArmada[] = [];
  if (temCorrida) presentes.push('corrida');
  if (temCaminhada) presentes.push('caminhada');
  if (temNatacao450) presentes.push('natacao_450');

  if (presentes.length === 0) return null;
  if (presentes.length === 1) return presentes[0]!;

  const ativa = item.modalidadeDistanciaAtiva;
  if (ativa && presentes.includes(ativa)) return ativa;

  type Cand = { m: ModalidadeDistanciaArmada; iso: string; data: string };
  const cands: Cand[] = [];
  if (temCorrida) {
    cands.push({
      m: 'corrida',
      iso: (item.corridaRegistradaEm || '').trim(),
      data: (item.dataTafCorrida || '').trim(),
    });
  }
  if (temCaminhada) {
    cands.push({
      m: 'caminhada',
      iso: (item.caminhadaRegistradaEm || '').trim(),
      data: (item.dataTafCaminhada || '').trim(),
    });
  }
  if (temNatacao450) {
    cands.push({
      m: 'natacao_450',
      iso: (item.natacao450RegistradaEm || '').trim(),
      data: (item.dataTafNatacao450 || '').trim(),
    });
  }

  const comIso = cands.filter((c) => c.iso);
  if (comIso.length >= 2) {
    comIso.sort((a, b) => b.iso.localeCompare(a.iso));
    return comIso[0]!.m;
  }

  const comData = cands.filter((c) => c.data);
  if (comData.length >= 2) {
    comData.sort((a, b) => compareDataBr(b.data, a.data));
    if (compareDataBr(comData[0]!.data, comData[1]!.data) !== 0) {
      return comData[0]!.m;
    }
  }

  return presentes[0]!;
}

export function modalidadeCorridaCaminhadaDispensavel(
  item: LinhaCorridaCaminhada,
  alvo: ModalidadeDistanciaArmada,
): boolean {
  const vigente = modalidadeCorridaCaminhadaVigente(item);
  if (!vigente) return false;
  return vigente !== alvo;
}

type LinhaPdfCorridaCaminhada = LinhaCorridaCaminhada & {
  rubricaCorridaSvg?: string;
  rubricaCaminhadaSvg?: string;
  tempoCorrida?: string;
  tempoCaminhada?: string;
};

/** Quais blocos de colunas (corrida / caminhada) incluir no PDF do conjunto. */
export function colunasDistanciaPdfVisiveis(linhas: LinhaCorridaCaminhada[]): {
  mostrarCorrida: boolean;
  mostrarCaminhada: boolean;
} {
  let mostrarCorrida = false;
  let mostrarCaminhada = false;
  for (const item of linhas) {
    const vigente = modalidadeCorridaCaminhadaVigente(item);
    if (
      vigente === 'corrida' ||
      modalidadeConcluida(item.notaCorrida, item.situacaoCorrida)
    ) {
      mostrarCorrida = true;
    }
    if (
      vigente === 'caminhada' ||
      modalidadeConcluida(item.notaCaminhada, item.situacaoCaminhada)
    ) {
      mostrarCaminhada = true;
    }
    if (mostrarCorrida && mostrarCaminhada) break;
  }
  return { mostrarCorrida, mostrarCaminhada };
}

/** Valores de corrida/caminhada para PDF: só a modalidade vigente é exibida. */
export function valoresCorridaCaminhadaParaPdf(item: LinhaPdfCorridaCaminhada): {
  notaCorrida: string;
  situacaoCorrida: string;
  rubricaCorridaSvg: string | undefined;
  tempoCorrida: string;
  notaCaminhada: string;
  situacaoCaminhada: string;
  rubricaCaminhadaSvg: string | undefined;
  tempoCaminhada: string;
} {
  const vigente = modalidadeCorridaCaminhadaVigente(item);
  const vazio = '—';
  const tempoOuVazio = (t?: string) => {
    const s = (t ?? '').trim();
    return s && s !== '—' ? s : '';
  };

  if (vigente === 'corrida') {
    return {
      notaCorrida: item.notaCorrida || vazio,
      situacaoCorrida: item.situacaoCorrida || vazio,
      rubricaCorridaSvg: item.rubricaCorridaSvg,
      tempoCorrida: tempoOuVazio(item.tempoCorrida),
      notaCaminhada: vazio,
      situacaoCaminhada: vazio,
      rubricaCaminhadaSvg: undefined,
      tempoCaminhada: '',
    };
  }

  if (vigente === 'caminhada') {
    return {
      notaCorrida: vazio,
      situacaoCorrida: vazio,
      rubricaCorridaSvg: undefined,
      tempoCorrida: '',
      notaCaminhada: item.notaCaminhada || vazio,
      situacaoCaminhada: item.situacaoCaminhada || vazio,
      rubricaCaminhadaSvg: item.rubricaCaminhadaSvg,
      tempoCaminhada: tempoOuVazio(item.tempoCaminhada),
    };
  }

  // natacao_450 vigente ou sem vigente: oculta corrida/caminhada no PDF de distância.
  if (vigente === 'natacao_450') {
    return {
      notaCorrida: vazio,
      situacaoCorrida: vazio,
      rubricaCorridaSvg: undefined,
      tempoCorrida: '',
      notaCaminhada: vazio,
      situacaoCaminhada: vazio,
      rubricaCaminhadaSvg: undefined,
      tempoCaminhada: '',
    };
  }

  return {
    notaCorrida: item.notaCorrida || vazio,
    situacaoCorrida: item.situacaoCorrida || vazio,
    rubricaCorridaSvg: item.rubricaCorridaSvg,
    tempoCorrida: tempoOuVazio(item.tempoCorrida),
    notaCaminhada: item.notaCaminhada || vazio,
    situacaoCaminhada: item.situacaoCaminhada || vazio,
    rubricaCaminhadaSvg: item.rubricaCaminhadaSvg,
    tempoCaminhada: tempoOuVazio(item.tempoCaminhada),
  };
}

/** Modalidade(s) oposta(s) a uma prova de distância no TAF Armada. */
export function modalidadesDistanciaOpostas(
  prova: ModalidadeDistanciaArmada,
): ModalidadeDistanciaArmada[] {
  return MODALIDADES_DISTANCIA.filter((m) => m !== prova);
}

/** @deprecated Prefer {@link modalidadesDistanciaOpostas}. */
export function modalidadeDistanciaOposta(
  prova: 'corrida' | 'caminhada',
): ModalidadeExcludenteSubstituta {
  return prova === 'corrida' ? 'caminhada' : 'corrida';
}

export async function removerModalidadeOpostaDistanciaDoHistorico(
  nip: string,
  prova: ModalidadeDistanciaArmada,
  cadastro: CadastroItemPersist,
): Promise<void> {
  for (const oposta of modalidadesDistanciaOpostas(prova)) {
    await removerParticipanteModalidadeDoHistorico(nip, oposta, cadastro, {
      arquivarSubstituicao: true,
    });
  }
}
