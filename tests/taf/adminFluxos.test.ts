import { describe, expect, it } from 'vitest';
import {
  PRAZO_PROTESTO_MINUTOS,
  PRAZO_RECURSO_DIAS,
  criarEventoProtesto,
  criarEventoRecurso,
  eventoDentroDoPrazo,
  prazoLimiteProtesto,
  prazoLimiteRecurso,
} from '../../src/taf/tafPrazosAdmin';
import {
  resultadoFinalAprRep,
  textoAssentamentoArmada,
  textoAssentamentoCfn,
  textoAssentamentoNaoRealizacao,
} from '../../src/utils/assentamentoTafTexto';
import {
  csvFromRows,
  montarCsvAnexoE,
  montarCsvAnexoF,
  montarCsvAnexoD,
  montarTxtAssentamentos,
  resumoParaAnexoD,
} from '../../src/utils/relatorioAnualTaf';
import type { ResultadoGeralItem } from '../../src/utils/resultadoTafCadastro';

function linhaBase(partial: Partial<ResultadoGeralItem> = {}): ResultadoGeralItem {
  return {
    id: '1',
    postoGrad: 'CB',
    nip: '12.3456.78',
    nome: 'Fulano',
    notaCorrida: '80',
    situacaoCorrida: 'Aprovado',
    notaCaminhada: '—',
    situacaoCaminhada: '—',
    notaNatacao: '70',
    situacaoNatacao: 'Aprovado',
    notaNatacao450: '—',
    situacaoNatacao450: '—',
    permanenciaTempo: '10:00',
    situacaoPermanencia: 'Aprovado',
    notaFlexaoBarra: '—',
    situacaoFlexaoBarra: '—',
    notaFlexaoSolo: '—',
    situacaoFlexaoSolo: '—',
    notaAbdominalRemador: '—',
    situacaoAbdominalRemador: '—',
    notaAbdominalPrancha: '60',
    situacaoAbdominalPrancha: 'Aprovado',
    dataTafCorrida: '15/03/2026',
    statusTaf: 'Completo',
    ...partial,
  };
}

describe('prazos recurso/protesto', () => {
  it('recurso: 14 dias após a primeira aplicação', () => {
    const inicio = new Date(2026, 2, 1, 10, 0, 0);
    const limite = prazoLimiteRecurso(inicio);
    expect(PRAZO_RECURSO_DIAS).toBe(14);
    expect(limite.getDate()).toBe(15);
    expect(limite.getMonth()).toBe(2);

    const evento = criarEventoRecurso({
      dataPrimeiraAplicacao: inicio,
      solicitadoEm: new Date(2026, 2, 2),
    });
    expect(evento.tipo).toBe('recurso');
    expect(eventoDentroDoPrazo(evento, new Date(2026, 2, 10))).toBe(true);
    expect(eventoDentroDoPrazo(evento, new Date(2026, 2, 20))).toBe(false);
  });

  it('protesto: 60 minutos após o término das baterias', () => {
    const termino = new Date(2026, 2, 1, 9, 0, 0);
    const limite = prazoLimiteProtesto(termino);
    expect(PRAZO_PROTESTO_MINUTOS).toBe(60);
    expect(limite.getHours()).toBe(10);

    const evento = criarEventoProtesto({
      terminoBaterias: termino,
      solicitadoEm: new Date(2026, 2, 1, 9, 15, 0),
      motivo: 'Evento fortuito',
    });
    expect(evento.motivo).toBe('Evento fortuito');
    expect(eventoDentroDoPrazo(evento, new Date(2026, 2, 1, 9, 50, 0))).toBe(true);
    expect(eventoDentroDoPrazo(evento, new Date(2026, 2, 1, 10, 1, 0))).toBe(false);
  });
});

describe('assentamentos APR/REP', () => {
  it('monta texto Armada com APR', () => {
    const txt = textoAssentamentoArmada(linhaBase());
    expect(txt).toContain('DIVERSOS - TESTE DE AVALIAÇÃO FÍSICA ANUAL');
    expect(txt).toContain('Natação: 70 pontos');
    expect(txt).toContain('Permanência dentro da água: 50 pontos');
    expect(txt).toContain('APROVADO (APR)');
  });

  it('monta texto CFN com REP se houver reprovação', () => {
    const txt = textoAssentamentoCfn(
      linhaBase({
        notaFlexaoBarra: 'REPROVADO',
        situacaoFlexaoBarra: 'Reprovado',
        notaCorrida: '80',
      }),
    );
    expect(txt).toContain('Flexão na barra: REP pontos');
    expect(txt).toContain('REPROVADO (REP)');
  });

  it('não realização', () => {
    const txt = textoAssentamentoNaoRealizacao(2026, 'licença médica');
    expect(txt).toContain('ano de 2026');
    expect(txt).toContain('licença médica');
  });

  it('resultadoFinalAprRep', () => {
    expect(resultadoFinalAprRep({ notas: ['80', '70', '50'] })).toBe('APR');
    expect(resultadoFinalAprRep({ notas: ['80', 'REPROVADO'] })).toBe('REP');
    expect(resultadoFinalAprRep({ notas: ['80'], statusTaf: 'Parcial' })).toBe('REP');
  });
});

describe('relatórios Anexos D/E/F', () => {
  it('csvFromRows escapa ; e aspas', () => {
    expect(csvFromRows([['a', 'b;c', 'd"e']])).toBe('a;"b;c";"d""e"');
  });

  it('Anexo E contém colunas Armada', () => {
    const csv = montarCsvAnexoE([linhaBase()]);
    expect(csv).toContain('ANEXO E');
    expect(csv).toContain('CAMINHADA ou NATAÇÃO 450m');
    expect(csv).toContain('Fulano');
    expect(csv).toContain('APROVADO');
  });

  it('Anexo F contém colunas CFN', () => {
    const csv = montarCsvAnexoF([
      linhaBase({
        notaFlexaoBarra: '90',
        situacaoFlexaoBarra: 'Aprovado',
        notaFlexaoSolo: '—',
      }),
    ]);
    expect(csv).toContain('ANEXO F');
    expect(csv).toContain('FLEXÃO BARRA');
    expect(csv).toContain('90');
  });

  it('Anexo D e assentamentos', () => {
    const lista = [linhaBase()];
    const d = montarCsvAnexoD({ ano: 2026, aptos: 1 });
    expect(d).toContain('ANEXO D');
    expect(d).toContain('VIII - Militares considerados aptos');
    const txt = montarTxtAssentamentos(lista, 'armada');
    expect(txt).toContain('Fulano');
    expect(txt).toContain('APROVADO (APR)');
    expect(resumoParaAnexoD(lista).aptos).toBe(1);
  });
});
