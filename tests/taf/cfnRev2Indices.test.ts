import { describe, expect, it } from 'vitest';
import { faixaEtariaFn, faixaEtariaFnUnificada } from '../../src/taf/fnFaixaEtaria';
import { notaPorRepeticoes } from '../../src/taf/fnRepeticoesNota';
import { notaCorrida3200, tempoMaximoNota50Corrida3200 } from '../../src/taf/corrida3200Nota';
import { notaNatacao100, tempoMaximoNota50Natacao100 } from '../../src/taf/natacao100Nota';
import { notaAbdominalPrancha } from '../../src/taf/abdominalPranchaNota';

function mmssToMs(mmss: string): number {
  const [mm, ss] = mmss.split(':').map((x) => parseInt(x, 10));
  return (mm * 60 + ss) * 1000;
}

describe('faixaEtariaFnUnificada (Rev. 2)', () => {
  it('unifica ≥50 em 50+', () => {
    expect(faixaEtariaFnUnificada(50)).toBe('50+');
    expect(faixaEtariaFnUnificada(54)).toBe('50+');
    expect(faixaEtariaFnUnificada(55)).toBe('50+');
    expect(faixaEtariaFnUnificada(70)).toBe('50+');
  });

  it('remador/prancha ainda usam 50-54 / 55-60', () => {
    expect(faixaEtariaFn(50)).toBe('50-54');
    expect(faixaEtariaFn(55)).toBe('55-60');
  });
});

describe('flexão na barra Rev. 2', () => {
  it('18–25: 6 reps = nota 50 (antes era 7)', () => {
    expect(notaPorRepeticoes('flexao_barra', 6, 22, 'M')).toEqual({ kind: 'nota', valor: 50 });
    expect(notaPorRepeticoes('flexao_barra', 5, 22, 'M')).toEqual({ kind: 'reprovado' });
    expect(notaPorRepeticoes('flexao_barra', 13, 22, 'M')).toEqual({ kind: 'nota', valor: 100 });
  });

  it('≥50: 1 rep = nota 50; 55 anos usa mesma faixa que 50', () => {
    expect(notaPorRepeticoes('flexao_barra', 1, 50, 'M')).toEqual({ kind: 'nota', valor: 50 });
    expect(notaPorRepeticoes('flexao_barra', 1, 58, 'M')).toEqual({ kind: 'nota', valor: 50 });
    expect(notaPorRepeticoes('flexao_barra', 6, 58, 'M')).toEqual({ kind: 'nota', valor: 100 });
  });
});

describe('flexão no solo Rev. 2 (≥50 unificado)', () => {
  it('55 anos masculino usa índices do antigo 50–54 (8 = nota 50)', () => {
    expect(notaPorRepeticoes('flexao_solo', 8, 55, 'M')).toEqual({ kind: 'nota', valor: 50 });
    expect(notaPorRepeticoes('flexao_solo', 7, 55, 'M')).toEqual({ kind: 'reprovado' });
  });

  it('55 anos feminino: 6 = nota 50', () => {
    expect(notaPorRepeticoes('flexao_solo', 6, 55, 'F')).toEqual({ kind: 'nota', valor: 50 });
  });
});

describe('abdominal remador 2026 (inalterado)', () => {
  it('mantém faixas 50–54 e 55–60 distintas', () => {
    expect(notaPorRepeticoes('abdominal_remador', 15, 52, 'M')).toEqual({ kind: 'nota', valor: 50 });
    expect(notaPorRepeticoes('abdominal_remador', 12, 52, 'M')).toEqual({ kind: 'reprovado' });
    expect(notaPorRepeticoes('abdominal_remador', 12, 56, 'M')).toEqual({ kind: 'nota', valor: 50 });
  });
});

describe('prancha alternativa 2026 (inalterada)', () => {
  it('mantém 50–54 / 55–60', () => {
    expect(notaAbdominalPrancha(mmssToMs('1:25'), 52, 'M')).toEqual({ kind: 'nota', valor: 50 });
    expect(notaAbdominalPrancha(mmssToMs('1:15'), 56, 'M')).toEqual({ kind: 'nota', valor: 50 });
  });
});

describe('natação 100 m feminina Rev. 2', () => {
  it('18–30: 03:40 = nota 50 (antes 04:00)', () => {
    expect(notaNatacao100(mmssToMs('03:40'), 25, 'F')).toEqual({ kind: 'nota', valor: 50 });
    expect(notaNatacao100(mmssToMs('03:41'), 25, 'F')).toEqual({ kind: 'reprovado' });
    expect(notaNatacao100(mmssToMs('02:00'), 25, 'F')).toEqual({ kind: 'nota', valor: 100 });
  });

  it('masculino permanece igual à Rev. 1', () => {
    expect(notaNatacao100(mmssToMs('03:20'), 25, 'M')).toEqual({ kind: 'nota', valor: 50 });
    expect(tempoMaximoNota50Natacao100(25, 'M')).toBe('03:20');
  });
});

describe('corrida 3200 m Rev. 2', () => {
  it('≥50 unificado: 55 anos usa limites do antigo 50–54', () => {
    expect(notaCorrida3200(mmssToMs('22:56'), 55, 'M')).toEqual({ kind: 'nota', valor: 50 });
    expect(notaCorrida3200(mmssToMs('22:57'), 55, 'M')).toEqual({ kind: 'reprovado' });
    expect(tempoMaximoNota50Corrida3200(55, 'M')).toBe('22:56');
  });

  it('feminino ≥50: 26:40 = nota 50', () => {
    expect(notaCorrida3200(mmssToMs('26:40'), 58, 'F')).toEqual({ kind: 'nota', valor: 50 });
    expect(notaCorrida3200(mmssToMs('26:41'), 58, 'F')).toEqual({ kind: 'reprovado' });
  });
});
