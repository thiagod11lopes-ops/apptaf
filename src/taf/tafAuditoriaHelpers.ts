/**
 * Auditoria do TAF-a / Aspecto Militar (CGCFN-108 Rev. 2 Cap. 7).
 * Etapa 7 — helpers de consulta; não altera notas do TAF-a da OM.
 */

/** §7.2.3 — discrepância se a pontuação na auditoria for ≥ 20 pontos abaixo da OM. */
export const DELTA_DISCREPANCIA_AUDITORIA = 20;

export type ResultadoDiscrepanciaAuditoria =
  | { kind: 'ok'; delta: number }
  | { kind: 'discrepante'; delta: number }
  | { kind: 'invalido'; motivo: string };

/**
 * Compara nota da OM com a nota da auditoria CEFAN na mesma modalidade.
 * Ex.: OM 90 e auditoria ≤ 70 → discrepante.
 */
export function avaliarDiscrepanciaAuditoria(
  notaOm: number,
  notaAuditoria: number,
): ResultadoDiscrepanciaAuditoria {
  if (!Number.isFinite(notaOm) || !Number.isFinite(notaAuditoria)) {
    return { kind: 'invalido', motivo: 'Notas inválidas.' };
  }
  if (notaOm < 0 || notaAuditoria < 0) {
    return { kind: 'invalido', motivo: 'Notas negativas.' };
  }
  const delta = notaOm - notaAuditoria;
  if (delta >= DELTA_DISCREPANCIA_AUDITORIA) {
    return { kind: 'discrepante', delta };
  }
  return { kind: 'ok', delta };
}

export function limiarDiscrepancia(notaOm: number): number {
  return notaOm - DELTA_DISCREPANCIA_AUDITORIA;
}

export const RESUMO_AUDITORIA_TAF = [
  'Coordenada pelo CEFAN (OMOT de Educação Física e Desportos).',
  'Propósitos: gestão, identificação de riscos/erros, conformidade e confiabilidade dos relatórios.',
  `Discrepância (§7.2.3): pontuação na auditoria ≥ ${DELTA_DISCREPANCIA_AUDITORIA} pontos abaixo do resultado da OM na mesma prova.`,
  'Resultado discrepante na auditoria substitui o TAF-a da OM para efeitos legais (§7.2.5).',
  'Protesto na auditoria: mesma regra do TAF-a (até 60 min após as baterias).',
] as const;
