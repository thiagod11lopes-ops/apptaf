import type { CadastroItemPersist } from '../services/cadastrosIndexedDb';
import type { TipoProvaAplicada } from '../services/resultadosAplicadosIndexedDb';

export type ModalidadeResultadoTaf =
  | 'corrida'
  | 'natacao'
  | 'permanencia'
  | 'caminhada'
  | 'natacao_450'
  | 'flexao_barra'
  | 'flexao_solo'
  | 'abdominal_remador'
  | 'abdominal_prancha';

const LABEL_MODALIDADE: Record<ModalidadeResultadoTaf, string> = {
  corrida: 'Corrida',
  natacao: 'Natação',
  permanencia: 'Permanência',
  caminhada: 'Caminhada',
  natacao_450: 'Natação 450 m',
  flexao_barra: 'Flexão na barra',
  flexao_solo: 'Flexão no solo',
  abdominal_remador: 'Abdominal remador',
  abdominal_prancha: 'Abdominal prancha',
};

export function labelModalidadeResultado(m: ModalidadeResultadoTaf): string {
  return LABEL_MODALIDADE[m];
}

/** Remove todos os campos de resultado da modalidade no cadastro (mantém dados pessoais). */
export function limparResultadoModalidadeCadastro(
  c: CadastroItemPersist,
  modalidade: ModalidadeResultadoTaf | TipoProvaAplicada,
): CadastroItemPersist {
  const next: CadastroItemPersist = { ...c };
  const legado = next as CadastroItemPersist & { tempo?: string };

  switch (modalidade) {
    case 'corrida':
      delete legado.tempo;
      next.tempoCorrida = undefined;
      next.notaCorrida = undefined;
      next.dataTafCorrida = undefined;
      next.rubricaCorridaSvg = undefined;
      if (next.modalidadeDistanciaAtiva === 'corrida') {
        next.modalidadeDistanciaAtiva = undefined;
      }
      break;
    case 'natacao':
      next.tempoNatacao = undefined;
      next.notaNatacao = undefined;
      next.resultadoNatacao = undefined;
      next.dataTafNatacao = undefined;
      next.rubricaNatacaoSvg = undefined;
      break;
    case 'permanencia':
      next.tempoPermanencia = undefined;
      next.resultadoPermanencia = undefined;
      next.dataTafPermanencia = undefined;
      next.rubricaPermanenciaSvg = undefined;
      if (
        next.resultadoNatacao === 'aprovado' ||
        next.resultadoNatacao === 'reprovado'
      ) {
        next.resultadoNatacao = undefined;
      }
      break;
    case 'caminhada':
      next.tempoCaminhada = undefined;
      next.notaCaminhada = undefined;
      next.dataTafCaminhada = undefined;
      next.rubricaCaminhadaSvg = undefined;
      if (next.modalidadeDistanciaAtiva === 'caminhada') {
        next.modalidadeDistanciaAtiva = undefined;
      }
      break;
    case 'natacao_450':
      next.tempoNatacao450 = undefined;
      next.notaNatacao450 = undefined;
      next.dataTafNatacao450 = undefined;
      next.rubricaNatacao450Svg = undefined;
      if (next.modalidadeDistanciaAtiva === 'natacao_450') {
        next.modalidadeDistanciaAtiva = undefined;
      }
      break;
    case 'flexao_barra':
      next.repsFlexaoBarra = undefined;
      next.notaFlexaoBarra = undefined;
      next.dataTafFlexaoBarra = undefined;
      break;
    case 'flexao_solo':
      next.repsFlexaoSolo = undefined;
      next.notaFlexaoSolo = undefined;
      next.dataTafFlexaoSolo = undefined;
      break;
    case 'abdominal_remador':
      next.repsAbdominalRemador = undefined;
      next.notaAbdominalRemador = undefined;
      next.dataTafAbdominalRemador = undefined;
      break;
    case 'abdominal_prancha':
      next.tempoAbdominalPrancha = undefined;
      next.notaAbdominalPrancha = undefined;
      next.dataTafAbdominalPrancha = undefined;
      break;
  }

  return next;
}

/** Remove resultados de todas as modalidades (mantém dados pessoais do cadastro). */
export function limparTodosResultadosTafCadastro(c: CadastroItemPersist): CadastroItemPersist {
  let next = c;
  for (const modalidade of [
    'corrida',
    'natacao',
    'permanencia',
    'caminhada',
    'natacao_450',
  ] as const) {
    next = limparResultadoModalidadeCadastro(next, modalidade);
  }
  return next;
}

/** true se o cadastro ainda tem algum campo de resultado de TAF. */
export function cadastroTemResultadoTaf(c: CadastroItemPersist): boolean {
  const legado = c as CadastroItemPersist & { tempo?: string };
  return Boolean(
    (legado.tempo ?? '').trim() ||
      (c.tempoCorrida ?? '').trim() ||
      (c.notaCorrida ?? '').trim() ||
      (c.dataTafCorrida ?? '').trim() ||
      (c.rubricaCorridaSvg ?? '').trim() ||
      (c.tempoNatacao ?? '').trim() ||
      (c.notaNatacao ?? '').trim() ||
      (c.resultadoNatacao ?? '').trim() ||
      (c.dataTafNatacao ?? '').trim() ||
      (c.rubricaNatacaoSvg ?? '').trim() ||
      (c.tempoPermanencia ?? '').trim() ||
      (c.resultadoPermanencia ?? '').trim() ||
      (c.dataTafPermanencia ?? '').trim() ||
      (c.rubricaPermanenciaSvg ?? '').trim() ||
      (c.tempoCaminhada ?? '').trim() ||
      (c.notaCaminhada ?? '').trim() ||
      (c.dataTafCaminhada ?? '').trim() ||
      (c.rubricaCaminhadaSvg ?? '').trim() ||
      (c.tempoNatacao450 ?? '').trim() ||
      (c.notaNatacao450 ?? '').trim() ||
      (c.dataTafNatacao450 ?? '').trim() ||
      (c.rubricaNatacao450Svg ?? '').trim() ||
      c.modalidadeDistanciaAtiva === 'corrida' ||
      c.modalidadeDistanciaAtiva === 'caminhada' ||
      c.modalidadeDistanciaAtiva === 'natacao_450',
  );
}
