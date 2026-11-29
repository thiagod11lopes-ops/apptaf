import { describe, expect, it } from 'vitest';
import {
  ANO_BASE_TAF_DEFAULT,
  BASELINE_MOTOR_NOTAS_ARQUIVOS,
  isAnoBaseTafValido,
  resolveAnoBaseTaf,
  rotuloAnoBaseVigenteNoApp,
  rotuloNormaCgcfn108,
} from '../../src/taf/anoBaseTaf';

describe('anoBaseTaf', () => {
  it('default é 2026', () => {
    expect(ANO_BASE_TAF_DEFAULT).toBe(2026);
    expect(resolveAnoBaseTaf(undefined)).toBe(2026);
    expect(resolveAnoBaseTaf(null)).toBe(2026);
  });

  it('aceita anos válidos e rejeita inválidos', () => {
    expect(isAnoBaseTafValido(2027)).toBe(true);
    expect(resolveAnoBaseTaf(2027)).toBe(2027);
    expect(resolveAnoBaseTaf(2027.9)).toBe(2027);
    expect(isAnoBaseTafValido(2019)).toBe(false);
    expect(resolveAnoBaseTaf(2019)).toBe(2026);
    expect(resolveAnoBaseTaf(Number.NaN)).toBe(2026);
  });

  it('mantém inventário baseline não vazio', () => {
    expect(BASELINE_MOTOR_NOTAS_ARQUIVOS.length).toBeGreaterThanOrEqual(8);
  });

  it('rótulos de consulta', () => {
    expect(rotuloNormaCgcfn108()).toContain('2ª Revisão');
    expect(rotuloAnoBaseVigenteNoApp()).toContain('2026');
  });
});
