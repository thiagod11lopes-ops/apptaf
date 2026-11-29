import { describe, expect, it } from 'vitest';
import {
  caminhadaDisponivel,
  natacao450Disponivel,
} from '../../src/taf/armadaPeriodoAno';
import {
  notaNatacao450,
  tempoMaximoNota50Natacao450,
  textoNotaNatacao450,
} from '../../src/taf/natacao450Nota';
import { calcularNotaLinhaTempo, aplicarResultadoNoCadastro } from '../../src/screens/aplicarTafNotaHelpers';
import type { CadastroItemPersist } from '../../src/services/cadastrosIndexedDb';
import { avisoModalidadeExcludente } from '../../src/utils/corridaCaminhadaExcludente';

function mmssToMs(mmss: string): number {
  const [mm, ss] = mmss.split(':').map((x) => parseInt(x, 10));
  return (mm * 60 + ss) * 1000;
}

describe('disponibilidade natação 450 / caminhada', () => {
  it('450 m a partir de 2027; caminhada até 2031', () => {
    expect(natacao450Disponivel(2026)).toBe(false);
    expect(natacao450Disponivel(2027)).toBe(true);
    expect(caminhadaDisponivel(2031)).toBe(true);
    expect(caminhadaDisponivel(2032)).toBe(false);
  });
});

describe('natação 450 Anexo P', () => {
  it('2026 não aplicável', () => {
    expect(notaNatacao450(mmssToMs('08:00'), 22, 'M', 2026)).toEqual({ kind: 'nao_aplicavel' });
    expect(textoNotaNatacao450(mmssToMs('08:00'), 22, 'M', 2026)).toBe('—');
    expect(tempoMaximoNota50Natacao450(22, 'M', 2026)).toBeNull();
  });

  it('2027–2028 M 18–30: 13:53 = 50; 08:00 = 100; 13:54 reprova', () => {
    expect(tempoMaximoNota50Natacao450(22, 'M', 2027)).toBe('13:53');
    expect(notaNatacao450(mmssToMs('13:53'), 22, 'M', 2027)).toEqual({ kind: 'nota', valor: 50 });
    expect(notaNatacao450(mmssToMs('08:00'), 22, 'M', 2027)).toEqual({ kind: 'nota', valor: 100 });
    expect(notaNatacao450(mmssToMs('13:54'), 22, 'M', 2027)).toEqual({ kind: 'reprovado' });
  });

  it('2029 endurece; 2031 endurece de novo', () => {
    expect(tempoMaximoNota50Natacao450(22, 'M', 2029)).toBe('13:29');
    expect(tempoMaximoNota50Natacao450(22, 'M', 2031)).toBe('12:58');
    expect(tempoMaximoNota50Natacao450(22, 'F', 2027)).toBe('15:37');
    expect(tempoMaximoNota50Natacao450(22, 'F', 2031)).toBe('14:35');
  });

  it('calcularNotaLinhaTempo e persistência limpam corrida/caminhada', () => {
    const fb = { dataNascimento: '01/01/2000', sexo: 'M' as const };
    expect(calcularNotaLinhaTempo('natacao_450', mmssToMs('13:53'), fb, false, 2027)).toBe('50');
    expect(calcularNotaLinhaTempo('natacao_450', mmssToMs('08:00'), fb, false, 2026)).toBe('—');

    const base: CadastroItemPersist = {
      id: '1',
      nip: '12345678',
      nome: 'Teste',
      dataNascimento: '01/01/2000',
      categoria: 'Praças',
      sexo: 'M',
      tempoCorrida: '12:00:00',
      notaCorrida: '100',
      modalidadeDistanciaAtiva: 'corrida',
    };
    const next = aplicarResultadoNoCadastro(base, 'natacao_450', {
      tempoMs: mmssToMs('13:53'),
      modoTafNaval: false,
      anoBaseTaf: 2027,
    });
    expect(next.notaNatacao450).toBe('50');
    expect(next.modalidadeDistanciaAtiva).toBe('natacao_450');
    expect(next.tempoCorrida).toBeUndefined();
    expect(next.notaCorrida).toBeUndefined();
  });

  it('exclusão triádica corrida × caminhada × 450', () => {
    const comCorrida: CadastroItemPersist = {
      id: '1',
      nip: '12345678',
      nome: 'A',
      dataNascimento: '01/01/2000',
      categoria: 'Praças',
      notaCorrida: '80',
      tempoCorrida: '10:00:00',
    };
    expect(avisoModalidadeExcludente('natacao_450', comCorrida, false)).toBe('corrida');
    expect(avisoModalidadeExcludente('natacao_450', comCorrida, true)).toBeNull();

    const com450: CadastroItemPersist = {
      ...comCorrida,
      notaCorrida: undefined,
      tempoCorrida: undefined,
      notaNatacao450: '70',
      tempoNatacao450: '11:00:00',
    };
    expect(avisoModalidadeExcludente('corrida', com450, false)).toBe('natacao_450');
    expect(avisoModalidadeExcludente('caminhada', com450, false)).toBe('natacao_450');
  });
});
