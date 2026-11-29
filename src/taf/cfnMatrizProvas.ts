/**
 * Matriz de provas CFN por ano-base (CGCFN-108 Rev. 2 §5.2 / §5.3 / §5.5.2).
 *
 * Documenta o que é padrão, alternativa ou indisponível — usada pelo seletor
 * do Aplicar TAF e pelos testes de regressão da Etapa 5.
 */

import { resolveAnoBaseTaf } from './anoBaseTaf';
import type { TipoProvaTAF } from './tafProvaTypes';

export type PapelProvaCfn = 'padrao' | 'alternativa' | 'indisponivel';

export type MatrizProvasCfn = {
  anoBase: number;
  /** Abdominal remador — padrão só em 2026. */
  abdominalRemador: PapelProvaCfn;
  /**
   * Prancha:
   * - 2026: alternativa médica ao remador (§5.2.3 b / §5.5.2 f 2026).
   * - ≥2027: padrão (§5.3.6 / §5.5.2 f prancha isométrica).
   */
  abdominalPrancha: PapelProvaCfn;
  /** Flexão na barra — padrão masculino; a partir de 2028 também força feminina. */
  flexaoBarra: PapelProvaCfn;
  /**
   * Flexão no solo:
   * - Masculino: alternativa médica à barra.
   * - Feminino 2027: padrão transitório de força.
   * - Feminino demais anos: disponível (2026 e ≥2028 como opção/alternativa).
   */
  flexaoSolo: PapelProvaCfn;
  /**
   * Sustentação isométrica na barra (feminino, facultativa em substituição às
   * flexões na barra — §5.3.4). Disponível conceitualmente ≥2028.
   * Observação: a Rev. 2 **não publica** tabela de pontuação no §5.5.2;
   * o app não inventa índices — só expõe a matriz.
   */
  sustentacaoBarra: PapelProvaCfn;
  /** Força feminina padrão no ano. */
  forcaFemininaPadrao: 'flexao_solo' | 'flexao_barra_ou_sustentacao';
};

export function matrizProvasCfn(anoBase?: number | null): MatrizProvasCfn {
  const a = resolveAnoBaseTaf(anoBase);

  if (a <= 2026) {
    return {
      anoBase: a,
      abdominalRemador: 'padrao',
      abdominalPrancha: 'alternativa',
      flexaoBarra: 'padrao',
      flexaoSolo: 'alternativa',
      sustentacaoBarra: 'indisponivel',
      forcaFemininaPadrao: 'flexao_solo',
    };
  }

  if (a === 2027) {
    return {
      anoBase: a,
      abdominalRemador: 'indisponivel',
      abdominalPrancha: 'padrao',
      flexaoBarra: 'padrao',
      flexaoSolo: 'padrao',
      sustentacaoBarra: 'indisponivel',
      forcaFemininaPadrao: 'flexao_solo',
    };
  }

  // ≥2028
  return {
    anoBase: a,
    abdominalRemador: 'indisponivel',
    abdominalPrancha: 'padrao',
    flexaoBarra: 'padrao',
    flexaoSolo: 'alternativa',
    sustentacaoBarra: 'alternativa',
    forcaFemininaPadrao: 'flexao_barra_ou_sustentacao',
  };
}

export function remadorCfnDisponivel(anoBase?: number | null): boolean {
  return matrizProvasCfn(anoBase).abdominalRemador !== 'indisponivel';
}

export function pranchaCfnPadrao(anoBase?: number | null): boolean {
  return matrizProvasCfn(anoBase).abdominalPrancha === 'padrao';
}

/** Tabelas de prancha isométrica CFN Rev. 2 (§5.5.2 f) a partir de 2027. */
export function usaTabelaPranchaCfnIsometrica(anoBase?: number | null): boolean {
  return resolveAnoBaseTaf(anoBase) >= 2027;
}

export function provaCfnVisivelNoSeletor(
  prova: TipoProvaTAF,
  anoBase?: number | null,
): boolean {
  const m = matrizProvasCfn(anoBase);
  if (prova === 'abdominal_remador') return m.abdominalRemador !== 'indisponivel';
  if (prova === 'abdominal_prancha') return m.abdominalPrancha !== 'indisponivel';
  return true;
}

export function rotuloHintCfnAnoBase(anoBase?: number | null): string {
  const m = matrizProvasCfn(anoBase);
  if (m.anoBase <= 2026) {
    return '2026 CFN: abdominal remador (prancha só como alternativa médica).';
  }
  if (m.anoBase === 2027) {
    return '2027 CFN: prancha isométrica padrão; força feminina = flexão no solo.';
  }
  return '≥2028 CFN: prancha isométrica padrão; força feminina = flexão/sustentação na barra.';
}
