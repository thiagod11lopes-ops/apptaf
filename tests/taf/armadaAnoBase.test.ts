import { describe, expect, it } from 'vitest';
import {
  periodoCorrida2400F,
  periodoCorrida2400M,
  periodoNatacao50,
  periodoPranchaArmada,
  pranchaArmadaDisponivel,
  usaTabelaPranchaArmada,
} from '../../src/taf/armadaPeriodoAno';
import { notaCorrida2400, tempoMaximoNota50Corrida2400 } from '../../src/taf/corrida2400Nota';
import { notaNatacao, tempoMaximoNota50Natacao } from '../../src/taf/natacaoNota';
import {
  notaAbdominalPranchaArmada,
  tempoMinimoNota50PranchaArmada,
} from '../../src/taf/abdominalPranchaArmadaNota';
import { calcularNotaLinhaTempo } from '../../src/screens/aplicarTafNotaHelpers';

function mmssToMs(mmss: string): number {
  const [mm, ss] = mmss.split(':').map((x) => parseInt(x, 10));
  return (mm * 60 + ss) * 1000;
}

describe('periodos Anexo P', () => {
  it('mapeia anos para períodos corretos', () => {
    expect(periodoCorrida2400M(2026)).toBe('2026');
    expect(periodoCorrida2400M(2027)).toBe('2027-2028');
    expect(periodoCorrida2400M(2030)).toBe('2029-2030');
    expect(periodoCorrida2400M(2031)).toBe('2031+');

    expect(periodoCorrida2400F(2026)).toBe('2026-2027');
    expect(periodoCorrida2400F(2027)).toBe('2026-2027');
    expect(periodoCorrida2400F(2028)).toBe('2028-2030');

    expect(periodoNatacao50(2026)).toBe('2026-2028');
    expect(periodoNatacao50(2029)).toBe('2029-2030');
    expect(periodoNatacao50(2031)).toBe('2031+');

    expect(periodoPranchaArmada(2026)).toBeNull();
    expect(periodoPranchaArmada(2027)).toBe('2027-2028');
  });
});

describe('corrida 2400 por anoBase', () => {
  it('2026 mantém baseline (14:30 = nota 50 em 18–25 M)', () => {
    expect(notaCorrida2400(mmssToMs('14:30'), 22, 'M', 2026)).toEqual({ kind: 'nota', valor: 50 });
    expect(tempoMaximoNota50Corrida2400(22, 'M', 2026)).toBe('14:30');
  });

  it('2027 endurece masculino (14:12 = nota 50; 14:30 reprova)', () => {
    expect(notaCorrida2400(mmssToMs('14:12'), 22, 'M', 2027)).toEqual({ kind: 'nota', valor: 50 });
    expect(notaCorrida2400(mmssToMs('14:30'), 22, 'M', 2027)).toEqual({ kind: 'reprovado' });
    expect(notaCorrida2400(mmssToMs('14:13'), 22, 'M', 2027)).toEqual({ kind: 'reprovado' });
    expect(tempoMaximoNota50Corrida2400(22, 'M', 2027)).toBe('14:12');
  });

  it('feminino 2026≡2027; 2028 muda', () => {
    expect(tempoMaximoNota50Corrida2400(22, 'F', 2026)).toBe('15:40');
    expect(tempoMaximoNota50Corrida2400(22, 'F', 2027)).toBe('15:40');
    expect(tempoMaximoNota50Corrida2400(22, 'F', 2028)).toBe('15:35');
  });

  it('omitir anoBase = 2026', () => {
    expect(tempoMaximoNota50Corrida2400(22, 'M')).toBe('14:30');
  });
});

describe('natação 50 por anoBase', () => {
  it('2026–2028 iguais; 2029 endurece', () => {
    expect(tempoMaximoNota50Natacao(25, 'M', 2026)).toBe('01:30');
    expect(tempoMaximoNota50Natacao(25, 'M', 2028)).toBe('01:30');
    expect(tempoMaximoNota50Natacao(25, 'M', 2029)).toBe('01:25');
    expect(notaNatacao(mmssToMs('01:25'), 25, 'M', 2029)).toEqual({ kind: 'nota', valor: 50 });
    expect(notaNatacao(mmssToMs('01:26'), 25, 'M', 2029)).toEqual({ kind: 'reprovado' });
  });
});

describe('prancha Armada (Etapa 3)', () => {
  it('2026 não aplicável; 2027 calcula Anexo P', () => {
    expect(pranchaArmadaDisponivel(2026)).toBe(false);
    expect(pranchaArmadaDisponivel(2027)).toBe(true);
    expect(usaTabelaPranchaArmada(false, 2027)).toBe(true);
    expect(usaTabelaPranchaArmada(true, 2027)).toBe(false);

    expect(notaAbdominalPranchaArmada(mmssToMs('01:05'), 22, 'M', 2026)).toEqual({
      kind: 'nao_aplicavel',
    });
    expect(notaAbdominalPranchaArmada(mmssToMs('01:05'), 22, 'M', 2027)).toEqual({
      kind: 'nota',
      valor: 50,
    });
    expect(tempoMinimoNota50PranchaArmada(22, 'M', 2027)).toBe('01:05');
  });

  it('calcularNotaLinhaTempo usa Anexo P no Armada 2027 e CFN no naval', () => {
    // 01/01/2004 → 22 anos em 2026 (faixa 18–25).
    const fb = { dataNascimento: '01/01/2004', sexo: 'M' as const };
    // Anexo P 2027 M 18-25 nota 50 = 01:05; CFN isométrica 2027 M 18-25 nota 50 = 2:10
    expect(calcularNotaLinhaTempo('abdominal_prancha', mmssToMs('01:05'), fb, false, 2027)).toBe(
      '50',
    );
    expect(calcularNotaLinhaTempo('abdominal_prancha', mmssToMs('01:05'), fb, true, 2027)).toBe(
      'REPROVADO',
    );
    expect(calcularNotaLinhaTempo('abdominal_prancha', mmssToMs('02:10'), fb, true, 2027)).toBe(
      '50',
    );
    expect(calcularNotaLinhaTempo('abdominal_prancha', mmssToMs('02:15'), fb, true, 2026)).toBe(
      '50',
    );
  });
});
