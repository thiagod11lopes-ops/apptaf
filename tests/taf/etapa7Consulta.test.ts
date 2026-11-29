import { describe, expect, it } from 'vitest';
import {
  agendamentoRespeitaReadaptacao,
  dataLimiteTafAnual,
  dataMinimaAgendamentoAposImpedimento,
  MOTIVOS_ADIAMENTO_TAF,
  PRAZO_TAF_ANUAL_DIA,
  PRAZO_TAF_ANUAL_MES,
  SEMANAS_READAPTACAO_MINIMAS,
  tafAnualDentroDoPrazo,
} from '../../src/taf/tafCalendarioAdmin';
import {
  avaliarDiscrepanciaAuditoria,
  DELTA_DISCREPANCIA_AUDITORIA,
  limiarDiscrepancia,
} from '../../src/taf/tafAuditoriaHelpers';
import {
  avaliarTafI,
  indicesTafIPorSexo,
  PERFIS_TAF_I,
  perfilTafI,
} from '../../src/taf/tafIngressoIndices';
import {
  dispensadoTafEspPorIdade,
  IDADE_DISPENSA_TAF_ESP,
  PRAZOS_TAF_ESP,
  RESUMO_TAF_ESP,
} from '../../src/taf/tafEspecialResumo';
import {
  CONSULTA_ASPECTO_MILITAR,
  CONSULTA_AUDITORIA,
  CONSULTA_TAF_ESP,
  CONSULTA_TAF_I,
  CONSULTA_TFM,
} from '../../src/data/normasConsultaExtra';

describe('calendário TAF-a (§5.2)', () => {
  it('prazo anual é 20/10', () => {
    expect(PRAZO_TAF_ANUAL_DIA).toBe(20);
    expect(PRAZO_TAF_ANUAL_MES).toBe(10);
    const lim = dataLimiteTafAnual(2026);
    expect(lim.getFullYear()).toBe(2026);
    expect(lim.getMonth()).toBe(9);
    expect(lim.getDate()).toBe(20);
  });

  it('dentro/fora do prazo anual', () => {
    expect(tafAnualDentroDoPrazo(new Date(2026, 9, 20, 12), 2026)).toBe(true);
    expect(tafAnualDentroDoPrazo(new Date(2026, 9, 21), 2026)).toBe(false);
  });

  it('readaptação mínima de 8 semanas após cessar impedimento', () => {
    expect(SEMANAS_READAPTACAO_MINIMAS).toBe(8);
    const cessacao = new Date(2026, 0, 1);
    const min = dataMinimaAgendamentoAposImpedimento(cessacao);
    expect(min.getTime()).toBe(new Date(2026, 1, 26).getTime());
    expect(agendamentoRespeitaReadaptacao(cessacao, new Date(2026, 1, 26))).toBe(true);
    expect(agendamentoRespeitaReadaptacao(cessacao, new Date(2026, 1, 25))).toBe(false);
  });

  it('motivos de adiamento cobrem §5.2.7', () => {
    expect(MOTIVOS_ADIAMENTO_TAF.length).toBeGreaterThanOrEqual(3);
    expect(MOTIVOS_ADIAMENTO_TAF.some((m) => m.ref.includes('5.2.7'))).toBe(true);
  });
});

describe('auditoria Cap. 7', () => {
  it('discrepância com Δ ≥ 20', () => {
    expect(DELTA_DISCREPANCIA_AUDITORIA).toBe(20);
    expect(avaliarDiscrepanciaAuditoria(90, 70)).toEqual({ kind: 'discrepante', delta: 20 });
    expect(avaliarDiscrepanciaAuditoria(90, 71)).toEqual({ kind: 'ok', delta: 19 });
    expect(limiarDiscrepancia(90)).toBe(70);
  });

  it('notas inválidas', () => {
    expect(avaliarDiscrepanciaAuditoria(NaN, 80).kind).toBe('invalido');
    expect(avaliarDiscrepanciaAuditoria(-1, 80).kind).toBe('invalido');
  });
});

describe('TAF-i §9.6', () => {
  it('perfis de referência estão cadastrados', () => {
    expect(PERFIS_TAF_I.length).toBeGreaterThanOrEqual(7);
    expect(perfilTafI('qc_armada_fn').ref).toBe('§9.6.2');
  });

  it('índices QC Armada/FN', () => {
    const m = indicesTafIPorSexo('qc_armada_fn', 'M');
    expect(m.corridaMaxSec).toBe(14 * 60 + 30);
    expect(m.natacaoDistanciaM).toBe(50);
    expect(m.natacaoMaxSec).toBe(90);
  });

  it('CPA/CAP: 16 min / 50 s (M) e 17 min / 1 min (F)', () => {
    const m = indicesTafIPorSexo('saude_eng_cpa_cap', 'M');
    const f = indicesTafIPorSexo('saude_eng_cpa_cap', 'F');
    expect(m.corridaMaxSec).toBe(16 * 60);
    expect(m.natacaoMaxSec).toBe(50);
    expect(f.corridaMaxSec).toBe(17 * 60);
    expect(f.natacaoMaxSec).toBe(60);
  });

  it('avaliarTafI aprovado/reprovado (praças FN)', () => {
    const ok = avaliarTafI('praca_fn_soldado', 'M', {
      corridaSec: 18 * 60,
      natacaoSec: 80,
      flexaoBarra: 3,
      flexaoSolo: 12,
      abdominal: 30,
    });
    expect(ok.aprovado).toBe(true);

    const fail = avaliarTafI('praca_fn_soldado', 'M', {
      corridaSec: 19 * 60,
      natacaoSec: 80,
      flexaoBarra: 3,
      flexaoSolo: 12,
      abdominal: 30,
    });
    expect(fail.aprovado).toBe(false);
    expect(fail.itens.some((i) => i.prova.startsWith('Corrida') && !i.ok)).toBe(true);
  });
});

describe('TAF-Esp Cap. 10', () => {
  it('dispensa por idade ≥ 50', () => {
    expect(IDADE_DISPENSA_TAF_ESP).toBe(50);
    expect(dispensadoTafEspPorIdade(49)).toBe(false);
    expect(dispensadoTafEspPorIdade(50)).toBe(true);
  });

  it('resumo e prazos CEFAN presentes', () => {
    expect(RESUMO_TAF_ESP.length).toBeGreaterThan(3);
    expect(PRAZOS_TAF_ESP.length).toBeGreaterThanOrEqual(3);
  });
});

describe('blocos de consulta Normas', () => {
  it('todos os capítulos Etapa 7 têm conteúdo', () => {
    for (const b of [
      CONSULTA_TFM,
      CONSULTA_ASPECTO_MILITAR,
      CONSULTA_AUDITORIA,
      CONSULTA_TAF_I,
      CONSULTA_TAF_ESP,
    ]) {
      expect(b.titulo.length).toBeGreaterThan(5);
      expect(b.itens.length).toBeGreaterThan(0);
    }
  });
});
