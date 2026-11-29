/**
 * TAF Especial — resumo normativo (CGCFN-108 Rev. 2 Cap. 10).
 * Etapa 7 — consulta; não substitui o motor do TAF-a.
 */

export const IDADE_DISPENSA_TAF_ESP = 50;

export function dispensadoTafEspPorIdade(idadeAnos: number): boolean {
  return Number.isFinite(idadeAnos) && idadeAnos >= IDADE_DISPENSA_TAF_ESP;
}

export const RESUMO_TAF_ESP = [
  'Finalidade: ratificar seleção para comissão no exterior (≥ 6 meses) ou cargo de Comando/Direção.',
  'Não substitui a obrigatoriedade do TAF-a corrente (§10.6.3 a).',
  'Provas = TAF do Corpo/Quadro do militar, sem testes alternativos (§10.3.1).',
  `Dispensa: idade ≥ ${IDADE_DISPENSA_TAF_ESP} anos (§10.1.3).`,
  'Aplicação centralizada pelo CEFAN; fora de sede: filmagem integral e envio criptografado.',
  'Reprovação / força maior: 2ª oportunidade em até 2 semanas (§10.5).',
  'Protesto: até 60 minutos após as baterias (mesma regra do TAF-a).',
] as const;

export const PRAZOS_TAF_ESP = [
  { prazo: 'Até 3 dias úteis após divulgação das seleções', acao: 'CEFAN publica datas no BONO' },
  { prazo: 'Até 2 dias úteis após BONO', acao: 'OM informa disponibilidade' },
  { prazo: 'Até 5 dias úteis após BONO', acao: 'CEFAN agenda / consolida filmagens e oficia resultados' },
  { prazo: 'Até 2 meses após divulgação das seleções', acao: 'Limite para realizar o TAF-Esp' },
] as const;
