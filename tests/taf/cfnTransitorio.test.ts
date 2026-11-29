import { describe, expect, it } from 'vitest';
import {
  matrizProvasCfn,
  remadorCfnDisponivel,
  pranchaCfnPadrao,
  usaTabelaPranchaCfnIsometrica,
} from '../../src/taf/cfnMatrizProvas';
import {
  notaAbdominalPrancha,
  tempoMinimoNota50PranchaCfn,
} from '../../src/taf/abdominalPranchaNota';
import { calcularNotaLinhaTempo } from '../../src/screens/aplicarTafNotaHelpers';

function mmssToMs(mmss: string): number {
  const [mm, ss] = mmss.split(':').map((x) => parseInt(x, 10));
  return (mm * 60 + ss) * 1000;
}

describe('matriz CFN transitória (Etapa 5)', () => {
  it('2026: remador padrão, prancha alternativa', () => {
    const m = matrizProvasCfn(2026);
    expect(m.abdominalRemador).toBe('padrao');
    expect(m.abdominalPrancha).toBe('alternativa');
    expect(m.forcaFemininaPadrao).toBe('flexao_solo');
    expect(m.sustentacaoBarra).toBe('indisponivel');
    expect(remadorCfnDisponivel(2026)).toBe(true);
    expect(pranchaCfnPadrao(2026)).toBe(false);
  });

  it('2027: prancha padrão, remador fora; força F = solo', () => {
    const m = matrizProvasCfn(2027);
    expect(m.abdominalRemador).toBe('indisponivel');
    expect(m.abdominalPrancha).toBe('padrao');
    expect(m.forcaFemininaPadrao).toBe('flexao_solo');
    expect(m.flexaoSolo).toBe('padrao');
    expect(remadorCfnDisponivel(2027)).toBe(false);
    expect(pranchaCfnPadrao(2027)).toBe(true);
  });

  it('2028+: força F = barra/sustentação; remador continua fora', () => {
    const m = matrizProvasCfn(2028);
    expect(m.abdominalRemador).toBe('indisponivel');
    expect(m.abdominalPrancha).toBe('padrao');
    expect(m.forcaFemininaPadrao).toBe('flexao_barra_ou_sustentacao');
    expect(m.sustentacaoBarra).toBe('alternativa');
    expect(m.flexaoSolo).toBe('alternativa');
  });
});

describe('prancha CFN por ano-base', () => {
  it('2026 mantém alternativa (2:15 = 50 em 18–25 M)', () => {
    expect(usaTabelaPranchaCfnIsometrica(2026)).toBe(false);
    expect(tempoMinimoNota50PranchaCfn(22, 'M', 2026)).toBe('2:15');
    expect(notaAbdominalPrancha(mmssToMs('2:15'), 22, 'M', 2026)).toEqual({
      kind: 'nota',
      valor: 50,
    });
  });

  it('2027 usa isométrica Rev. 2 (2:10 = 50; 2:09 reprova)', () => {
    expect(usaTabelaPranchaCfnIsometrica(2027)).toBe(true);
    expect(tempoMinimoNota50PranchaCfn(22, 'M', 2027)).toBe('2:10');
    expect(notaAbdominalPrancha(mmssToMs('2:10'), 22, 'M', 2027)).toEqual({
      kind: 'nota',
      valor: 50,
    });
    expect(notaAbdominalPrancha(mmssToMs('2:09'), 22, 'M', 2027)).toEqual({
      kind: 'reprovado',
    });
    expect(tempoMinimoNota50PranchaCfn(22, 'F', 2027)).toBe('1:40');
    expect(notaAbdominalPrancha(mmssToMs('1:40'), 22, 'F', 2027)).toEqual({
      kind: 'nota',
      valor: 50,
    });
  });

  it('calcularNotaLinhaTempo CFN distingue 2026 × 2027', () => {
    // 01/01/2004 → 22 anos em 2026 (faixa 18–25).
    const fb = { dataNascimento: '01/01/2004', sexo: 'M' as const };
    expect(calcularNotaLinhaTempo('abdominal_prancha', mmssToMs('2:15'), fb, true, 2026)).toBe(
      '50',
    );
    expect(calcularNotaLinhaTempo('abdominal_prancha', mmssToMs('2:10'), fb, true, 2027)).toBe(
      '50',
    );
    expect(calcularNotaLinhaTempo('abdominal_prancha', mmssToMs('2:09'), fb, true, 2027)).toBe(
      'REPROVADO',
    );
  });
});
