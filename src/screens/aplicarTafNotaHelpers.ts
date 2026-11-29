import type { CadastroItemPersist } from '../services/cadastrosIndexedDb';
import { idadeFromDataNascimento } from '../utils/idadeFromDataNascimento';
import { textoNotaAbdominalPrancha, notaAbdominalPranchaParaPersistencia } from '../taf/abdominalPranchaNota';
import {
  textoNotaAbdominalPranchaArmada,
} from '../taf/abdominalPranchaArmadaNota';
import { usaTabelaPranchaArmada } from '../taf/armadaPeriodoAno';
import { textoNotaCorrida3200, notaCorrida3200ParaPersistencia } from '../taf/corrida3200Nota';
import {
  textoNotaPorRepeticoes,
  notaRepeticoesParaPersistencia,
  type NotaRepeticoesResult,
} from '../taf/fnRepeticoesNota';
import { textoNotaNatacao100, notaNatacao100ParaPersistencia } from '../taf/natacao100Nota';
import { ANO_BASE_TAF_DEFAULT, resolveAnoBaseTaf } from '../taf/anoBaseTaf';
import { textoNotaCorrida, notaCorridaParaPersistencia } from '../taf/corrida2400Nota';
import { textoNotaNatacao, notaNatacaoParaPersistencia } from '../taf/natacaoNota';
import {
  textoNotaNatacao450,
  notaNatacao450ParaPersistencia,
} from '../taf/natacao450Nota';
import { textoNotaCaminhada, notaCaminhadaParaPersistencia } from '../taf/caminhada4800Nota';
import { formatMsByModality } from '../taf/tafTimeFormat';
import type { ModalidadeDistanciaArmada, TipoProvaTAF } from '../taf/tafProvaTypes';
import { dataHojeBr } from '../utils/tafRegistro';
import { limparResultadoModalidadeCadastro } from '../utils/limparResultadoModalidade';
import { formatNotaDesistenciaCorrida } from '../utils/notaReprovacaoTexto';

function limparOutrasModalidadesDistancia(
  cadastro: CadastroItemPersist,
  manter: ModalidadeDistanciaArmada,
): CadastroItemPersist {
  let next = cadastro;
  for (const m of ['corrida', 'caminhada', 'natacao_450'] as const) {
    if (m !== manter) next = limparResultadoModalidadeCadastro(next, m);
  }
  return next;
}

type NipOk = {
  dataNascimento: string;
  sexo?: 'M' | 'F';
};

export function calcularNotaLinhaTempo(
  prova: TipoProvaTAF,
  tempoMs: number,
  fb: NipOk,
  modoTafNaval: boolean,
  anoBaseTaf?: number | null,
): string {
  const idade = idadeFromDataNascimento(fb.dataNascimento);
  const anoBase = resolveAnoBaseTaf(anoBaseTaf);
  if (prova === 'corrida') {
    return modoTafNaval
      ? textoNotaCorrida3200(tempoMs, idade, fb.sexo)
      : textoNotaCorrida(tempoMs, idade, fb.sexo, anoBase);
  }
  if (prova === 'natacao') {
    return modoTafNaval
      ? textoNotaNatacao100(tempoMs, idade, fb.sexo)
      : textoNotaNatacao(tempoMs, idade, fb.sexo, anoBase);
  }
  if (prova === 'natacao_450') {
    return textoNotaNatacao450(tempoMs, idade, fb.sexo, anoBase);
  }
  if (prova === 'caminhada') {
    return textoNotaCaminhada(tempoMs, idade, fb.sexo);
  }
  if (prova === 'abdominal_prancha') {
    if (usaTabelaPranchaArmada(modoTafNaval, anoBase)) {
      return textoNotaAbdominalPranchaArmada(tempoMs, idade, fb.sexo, anoBase);
    }
    return textoNotaAbdominalPrancha(tempoMs, idade, fb.sexo, anoBase);
  }
  return '—';
}

export function calcularNotaLinhaReps(
  prova: 'flexao_barra' | 'flexao_solo' | 'abdominal_remador',
  repeticoes: number,
  fb: NipOk,
): string {
  const idade = idadeFromDataNascimento(fb.dataNascimento);
  return textoNotaPorRepeticoes(prova, repeticoes, idade, fb.sexo);
}

export function aplicarResultadoNoCadastro(
  cadastro: CadastroItemPersist,
  prova: TipoProvaTAF,
  opts: {
    tempoMs?: number;
    repeticoes?: number;
    modoTafNaval: boolean;
    /** Data do teste DD/MM/AAAA (padrão: hoje). */
    dataAplicacaoBr?: string;
    anoBaseTaf?: number | null;
  },
): CadastroItemPersist {
  const hoje = (opts.dataAplicacaoBr ?? '').trim() || dataHojeBr();
  const { tempoMs = 0, repeticoes, modoTafNaval } = opts;
  const idade = idadeFromDataNascimento(cadastro.dataNascimento);
  const sexo = cadastro.sexo;
  const anoBase = resolveAnoBaseTaf(opts.anoBaseTaf ?? cadastro.anoBaseTaf ?? ANO_BASE_TAF_DEFAULT);
  const comAnoBase = { ...cadastro, anoBaseTaf: anoBase };

  if (prova === 'natacao') {
    const tempoStr = formatMsByModality('natacao', tempoMs);
    const nota = modoTafNaval
      ? notaNatacao100ParaPersistencia(textoNotaNatacao100(tempoMs, idade, sexo))
      : notaNatacaoParaPersistencia(textoNotaNatacao(tempoMs, idade, sexo, anoBase));
    return { ...comAnoBase, tempoNatacao: tempoStr, dataTafNatacao: hoje, notaNatacao: nota };
  }

  if (prova === 'corrida') {
    const tempoStr = formatMsByModality('corrida', tempoMs);
    const nota = modoTafNaval
      ? notaCorrida3200ParaPersistencia(textoNotaCorrida3200(tempoMs, idade, sexo))
      : notaCorridaParaPersistencia(textoNotaCorrida(tempoMs, idade, sexo, anoBase));
    const base = modoTafNaval
      ? comAnoBase
      : limparOutrasModalidadesDistancia(comAnoBase, 'corrida');
    return {
      ...base,
      tempoCorrida: tempoStr,
      dataTafCorrida: hoje,
      notaCorrida: nota,
      ...(modoTafNaval ? {} : { modalidadeDistanciaAtiva: 'corrida' as const }),
    };
  }

  if (prova === 'caminhada') {
    const tempoStr = formatMsByModality('corrida', tempoMs);
    const nota = notaCaminhadaParaPersistencia(textoNotaCaminhada(tempoMs, idade, sexo));
    const base = limparOutrasModalidadesDistancia(comAnoBase, 'caminhada');
    return {
      ...base,
      tempoCaminhada: tempoStr,
      dataTafCaminhada: hoje,
      notaCaminhada: nota,
      modalidadeDistanciaAtiva: 'caminhada',
    };
  }

  if (prova === 'natacao_450') {
    const tempoStr = formatMsByModality('natacao', tempoMs);
    const nota = notaNatacao450ParaPersistencia(
      textoNotaNatacao450(tempoMs, idade, sexo, anoBase),
    );
    const base = limparOutrasModalidadesDistancia(comAnoBase, 'natacao_450');
    return {
      ...base,
      tempoNatacao450: tempoStr,
      dataTafNatacao450: hoje,
      notaNatacao450: nota,
      modalidadeDistanciaAtiva: 'natacao_450',
    };
  }

  if (prova === 'abdominal_prancha') {
    const tempoStr = formatMsByModality('natacao', tempoMs);
    const notaTexto = usaTabelaPranchaArmada(modoTafNaval, anoBase)
      ? textoNotaAbdominalPranchaArmada(tempoMs, idade, sexo, anoBase)
      : textoNotaAbdominalPrancha(tempoMs, idade, sexo, anoBase);
    const nota = notaAbdominalPranchaParaPersistencia(notaTexto);
    return {
      ...comAnoBase,
      ...(modoTafNaval ? { normaTaf: 'cfn' as const } : { normaTaf: 'armada' as const }),
      tempoAbdominalPrancha: tempoStr,
      dataTafAbdominalPrancha: hoje,
      notaAbdominalPrancha: nota,
    };
  }

  if (prova === 'flexao_barra' && repeticoes != null) {
    const nota = notaRepeticoesParaPersistencia(
      textoNotaPorRepeticoes('flexao_barra', repeticoes, idade, sexo),
    );
    return {
      ...comAnoBase,
      repsFlexaoBarra: repeticoes,
      dataTafFlexaoBarra: hoje,
      notaFlexaoBarra: nota,
    };
  }

  if (prova === 'flexao_solo' && repeticoes != null) {
    const nota = notaRepeticoesParaPersistencia(
      textoNotaPorRepeticoes('flexao_solo', repeticoes, idade, sexo),
    );
    return {
      ...comAnoBase,
      repsFlexaoSolo: repeticoes,
      dataTafFlexaoSolo: hoje,
      notaFlexaoSolo: nota,
    };
  }

  if (prova === 'abdominal_remador' && repeticoes != null) {
    const nota = notaRepeticoesParaPersistencia(
      textoNotaPorRepeticoes('abdominal_remador', repeticoes, idade, sexo),
    );
    return {
      ...comAnoBase,
      repsAbdominalRemador: repeticoes,
      dataTafAbdominalRemador: hoje,
      notaAbdominalRemador: nota,
    };
  }

  return comAnoBase;
}

/** Permanência: aprovado/reprovado com data (Registrador / Aplicar). */
export function aplicarPermanenciaNoCadastro(
  cadastro: CadastroItemPersist,
  resultado: 'aprovado' | 'reprovado',
  opts?: { dataAplicacaoBr?: string; tempoPermanencia?: string },
): CadastroItemPersist {
  const data = (opts?.dataAplicacaoBr ?? '').trim() || dataHojeBr();
  const tempo =
    (opts?.tempoPermanencia ?? '').trim() ||
    (cadastro.tempoPermanencia ?? '').trim() ||
    '10:00';
  return {
    ...cadastro,
    resultadoPermanencia: resultado,
    resultadoNatacao: undefined,
    tempoPermanencia: tempo,
    dataTafPermanencia: data,
  };
}

/** Desistência em corrida/natação: reprovado com data (teste aplicado). */
export function aplicarDesistenciaNoCadastro(
  cadastro: CadastroItemPersist,
  prova: 'corrida' | 'natacao' | 'natacao_450',
  opts: {
    modoTafNaval: boolean;
    /** Corrida: voltas marcadas no abandono → nota REP. (n VOLTA/VOLTAS). */
    voltasCompletas?: number;
    /** Tempo do cronômetro no abandono (ms). */
    tempoMs?: number | null;
  },
): CadastroItemPersist {
  const hoje = dataHojeBr();
  if (prova === 'corrida') {
    const base = opts.modoTafNaval
      ? cadastro
      : limparOutrasModalidadesDistancia(cadastro, 'corrida');
    const tempoStr =
      opts.tempoMs != null && Number.isFinite(opts.tempoMs) && opts.tempoMs >= 0
        ? formatMsByModality('corrida', opts.tempoMs)
        : undefined;
    return {
      ...base,
      tempoCorrida: tempoStr,
      dataTafCorrida: hoje,
      notaCorrida: formatNotaDesistenciaCorrida(opts.voltasCompletas ?? 0),
      ...(opts.modoTafNaval ? {} : { modalidadeDistanciaAtiva: 'corrida' as const }),
    };
  }
  if (prova === 'natacao_450') {
    const base = limparOutrasModalidadesDistancia(cadastro, 'natacao_450');
    return {
      ...base,
      tempoNatacao450:
        opts.tempoMs != null && Number.isFinite(opts.tempoMs) && opts.tempoMs >= 0
          ? formatMsByModality('natacao', opts.tempoMs)
          : undefined,
      dataTafNatacao450: hoje,
      notaNatacao450: 'REPROVADO',
      modalidadeDistanciaAtiva: 'natacao_450',
    };
  }
  return {
    ...cadastro,
    tempoNatacao:
      opts.tempoMs != null && Number.isFinite(opts.tempoMs) && opts.tempoMs >= 0
        ? formatMsByModality('natacao', opts.tempoMs)
        : undefined,
    dataTafNatacao: hoje,
    notaNatacao: 'REPROVADO',
  };
}

export type { NotaRepeticoesResult };
