import type { CadastroItemPersist } from '../services/cadastrosIndexedDb';
import { addCadastro } from '../services/cadastrosIndexedDb';
import {
  addSessaoAplicacao,
  type TipoProvaAplicada,
} from '../services/resultadosAplicadosIndexedDb';
import type { AplicadorAssinaturaResumo } from '../types/aplicadorAssinatura';
import {
  notaCorridaParaPersistencia,
  textoNotaCorridaFromCadastro,
} from '../taf/corrida2400Nota';
import {
  notaNatacaoParaPersistencia,
  textoNotaNatacaoFromCadastro,
} from '../taf/natacaoNota';
import { limparResultadoModalidadeCadastro } from './limparResultadoModalidade';
import { removerParticipanteModalidadeDoHistorico } from './registroModalidadeHistorico';
import { persistirSessoesRegistradorFromCadastro } from './sessoesUnificadasResultados';
import { dataHojeBr } from './tafRegistro';
import {
  tempoMinutosSegundosValido,
} from './formatMinutosSegundos';

export type EdicaoResultadoTafInput = {
  tempoCorrida: string;
  tempoNatacao: string;
  permanencia: 'aprovado' | 'reprovado' | null;
};

export function validarEdicaoResultadoTaf(input: EdicaoResultadoTafInput): string | null {
  if (!tempoMinutosSegundosValido(input.tempoCorrida.trim())) {
    return 'Corrida: use o formato MM:SS (ex.: 12:45). Deixe vazio para remover.';
  }
  if (!tempoMinutosSegundosValido(input.tempoNatacao.trim())) {
    return 'Natação: use o formato MM:SS (ex.: 12:45). Deixe vazio para remover.';
  }
  const tc = input.tempoCorrida.trim();
  const tn = input.tempoNatacao.trim();
  if (!tc && !tn && !input.permanencia) {
    return 'Informe ao menos um resultado (corrida, natação ou permanência).';
  }
  return null;
}

export function aplicarEdicaoNoCadastro(
  base: CadastroItemPersist,
  input: EdicaoResultadoTafInput,
  dataAplicacaoBr: string = dataHojeBr(),
): CadastroItemPersist {
  const data = dataAplicacaoBr.trim() || dataHojeBr();
  const tc = input.tempoCorrida.trim();
  const tn = input.tempoNatacao.trim();

  const next: CadastroItemPersist = {
    ...base,
    tempoCorrida: tc || undefined,
    tempoNatacao: tn || undefined,
    dataTafCorrida: tc ? data : undefined,
    dataTafNatacao: tn ? data : undefined,
    notaCorrida: tc
      ? notaCorridaParaPersistencia(
          textoNotaCorridaFromCadastro({
            tempoCorrida: tc,
            dataNascimento: base.dataNascimento,
            sexo: base.sexo,
            normaTaf: base.normaTaf,
            anoBaseTaf: base.anoBaseTaf,
          }),
        )
      : undefined,
    notaNatacao: tn
      ? notaNatacaoParaPersistencia(
          textoNotaNatacaoFromCadastro({
            tempoNatacao: tn,
            dataNascimento: base.dataNascimento,
            sexo: base.sexo,
            normaTaf: base.normaTaf,
            anoBaseTaf: base.anoBaseTaf,
          }),
        )
      : undefined,
    resultadoPermanencia: input.permanencia ?? undefined,
    dataTafPermanencia: input.permanencia ? data : undefined,
    tempoPermanencia: input.permanencia ? (base.tempoPermanencia ?? '10:00') : undefined,
    resultadoNatacao: undefined,
  };

  if (!tc) {
    next.dataTafCorrida = undefined;
    next.rubricaCorridaSvg = undefined;
  }
  if (!tn) {
    next.dataTafNatacao = undefined;
    next.rubricaNatacaoSvg = undefined;
  }
  if (!input.permanencia) {
    next.dataTafPermanencia = undefined;
    next.tempoPermanencia = undefined;
    next.resultadoPermanencia = undefined;
    next.rubricaPermanenciaSvg = undefined;
  }

  return next;
}

/** Salva edição no cadastro e sincroniza o histórico de sessões. */
export async function salvarResultadosTafEditados(
  base: CadastroItemPersist,
  input: EdicaoResultadoTafInput,
  dataAplicacaoBr?: string,
): Promise<CadastroItemPersist> {
  const erro = validarEdicaoResultadoTaf(input);
  if (erro) throw new Error(erro);

  const atualizado = aplicarEdicaoNoCadastro(base, input, dataAplicacaoBr);
  await addCadastro(atualizado);

  const tipos: TipoProvaAplicada[] = ['corrida', 'natacao', 'permanencia', 'caminhada'];
  for (const tipo of tipos) {
    await removerParticipanteModalidadeDoHistorico(atualizado.nip, tipo, atualizado, {
      arquivarSubstituicao: true,
    });
  }
  await persistirSessoesRegistradorFromCadastro(atualizado, addSessaoAplicacao);

  return atualizado;
}

export type CadastrarResultadosManualOpts = {
  cadastro: CadastroItemPersist;
  input: EdicaoResultadoTafInput;
  dataAplicacaoBr: string;
  rubricaMilitarSvg: string;
  aplicadorAssinatura: AplicadorAssinaturaResumo;
};

/** Cadastro manual: resultados + rúbrica do militar + assinatura do aplicador. */
export async function cadastrarResultadosManual(
  opts: CadastrarResultadosManualOpts,
): Promise<CadastroItemPersist> {
  const erro = validarEdicaoResultadoTaf(opts.input);
  if (erro) throw new Error(erro);
  const svg = opts.rubricaMilitarSvg.trim();
  if (!svg) throw new Error('Desenhe a rúbrica do militar para continuar.');

  const atualizado = aplicarEdicaoNoCadastro(opts.cadastro, opts.input, opts.dataAplicacaoBr);
  if (atualizado.tempoCorrida?.trim()) atualizado.rubricaCorridaSvg = svg;
  if (atualizado.tempoNatacao?.trim()) atualizado.rubricaNatacaoSvg = svg;
  if (atualizado.resultadoPermanencia) atualizado.rubricaPermanenciaSvg = svg;

  await addCadastro(atualizado);

  const tipos: TipoProvaAplicada[] = ['corrida', 'natacao', 'permanencia', 'caminhada'];
  for (const tipo of tipos) {
    await removerParticipanteModalidadeDoHistorico(atualizado.nip, tipo, atualizado, {
      arquivarSubstituicao: true,
    });
  }
  await persistirSessoesRegistradorFromCadastro(
    atualizado,
    addSessaoAplicacao,
    opts.aplicadorAssinatura,
  );

  return atualizado;
}

function limparTodosResultadosTafCadastro(c: CadastroItemPersist): CadastroItemPersist {
  let next = c;
  for (const modalidade of ['corrida', 'natacao', 'permanencia', 'caminhada'] as const) {
    next = limparResultadoModalidadeCadastro(next, modalidade);
  }
  return { ...next, resultadoNatacao: undefined };
}

/** Remove todos os resultados TAF do militar (cadastro + histórico). */
export async function excluirTodosResultadosTafMilitar(
  cadastro: CadastroItemPersist,
): Promise<CadastroItemPersist> {
  const atualizado = limparTodosResultadosTafCadastro(cadastro);
  await addCadastro(atualizado);

  const tipos: TipoProvaAplicada[] = ['corrida', 'natacao', 'permanencia', 'caminhada'];
  for (const tipo of tipos) {
    await removerParticipanteModalidadeDoHistorico(atualizado.nip, tipo, atualizado);
  }

  return atualizado;
}
