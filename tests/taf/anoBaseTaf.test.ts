import { describe, expect, it } from 'vitest';
import {
  ANO_BASE_REVISAO_ANTERIOR,
  ANO_BASE_TAF_DEFAULT,
  BASELINE_MOTOR_NOTAS_ARQUIVOS,
  anoCivilAplicacao,
  inferNormaFromAnoBase,
  isAnoBaseTafValido,
  resolveAnoBaseFromNorma,
  resolveAnoBaseTaf,
  rotuloAnoBaseVigenteNoApp,
  rotuloHintNormaSelecao,
  rotuloNormaCgcfn108,
  rotuloNormaCgcfn108Selecao,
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

  it('Rev. 2 usa ano civil automático com piso 2027 (prancha)', () => {
    expect(resolveAnoBaseFromNorma('rev2', new Date(2026, 5, 1))).toBe(2027);
    expect(resolveAnoBaseFromNorma('rev2', new Date(2027, 5, 1))).toBe(2027);
    expect(resolveAnoBaseFromNorma('rev2', new Date(2028, 0, 15))).toBe(2028);
    expect(anoCivilAplicacao(new Date(2030, 11, 31))).toBe(2030);
  });

  it('revisão anterior mapeia motor legado', () => {
    expect(ANO_BASE_REVISAO_ANTERIOR).toBe(2025);
    expect(resolveAnoBaseFromNorma('anterior')).toBe(2025);
    expect(inferNormaFromAnoBase(2025)).toBe('anterior');
    expect(inferNormaFromAnoBase(2026)).toBe('rev2');
    expect(inferNormaFromAnoBase(2028)).toBe('rev2');
  });

  it('rótulos de consulta', () => {
    expect(rotuloNormaCgcfn108()).toContain('2ª Revisão');
    expect(rotuloNormaCgcfn108Selecao('rev2')).toContain('2ª Revisão');
    expect(rotuloNormaCgcfn108Selecao('anterior')).toContain('anterior');
    expect(rotuloHintNormaSelecao('rev2', 2027)).toContain('2027');
    expect(rotuloAnoBaseVigenteNoApp()).toContain(String(ANO_BASE_TAF_DEFAULT));
  });

  it('mantém inventário baseline não vazio', () => {
    expect(BASELINE_MOTOR_NOTAS_ARQUIVOS.length).toBeGreaterThanOrEqual(8);
  });
});
