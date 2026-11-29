/**
 * Calendário e adiamento do TAF-a (CGCFN-108 Rev. 2 §5.2.1 / §5.2.7 / §5.2.8).
 * Etapa 7 — consulta/helpers; não altera notas.
 */

export const PRAZO_TAF_ANUAL_DIA = 20;
export const PRAZO_TAF_ANUAL_MES = 10; // outubro
export const SEMANAS_READAPTACAO_MINIMAS = 8;

export type MotivoAdiamentoTaf =
  | 'licenca_dgpm310'
  | 'missao_restritiva'
  | 'saude'
  | 'outro';

export const MOTIVOS_ADIAMENTO_TAF: {
  id: MotivoAdiamentoTaf;
  label: string;
  ref: string;
}[] = [
  {
    id: 'licenca_dgpm310',
    label: 'Licenças previstas na DGPM-310 que impossibilitem o teste até 20/10',
    ref: '§5.2.7 a)',
  },
  {
    id: 'missao_restritiva',
    label: 'Cargo, função ou missão restritiva (ex.: Posto Oceanográfico, Rádio-Farol, Antártica)',
    ref: '§5.2.7 b)',
  },
  {
    id: 'saude',
    label: 'Motivo comprovado pelo setor de saúde (gestantes, baixados, dispensados etc.)',
    ref: '§5.2.7 c)',
  },
  {
    id: 'outro',
    label: 'Outro motivo — consultar CEFAN',
    ref: '§5.2.9',
  },
];

/** Data-limite do TAF-a no ano civil (20/10). */
export function dataLimiteTafAnual(ano: number): Date {
  return new Date(ano, PRAZO_TAF_ANUAL_MES - 1, PRAZO_TAF_ANUAL_DIA, 23, 59, 59, 999);
}

export function tafAnualDentroDoPrazo(
  agora: Date | string | number = new Date(),
  ano?: number,
): boolean {
  const ref = agora instanceof Date ? agora : new Date(agora);
  const y = ano ?? ref.getFullYear();
  return ref.getTime() <= dataLimiteTafAnual(y).getTime();
}

/** Data mínima de agendamento: 8 semanas após cessar o impedimento. */
export function dataMinimaAgendamentoAposImpedimento(
  dataCessacaoImpedimento: Date | string | number,
): Date {
  const d =
    dataCessacaoImpedimento instanceof Date
      ? new Date(dataCessacaoImpedimento.getTime())
      : new Date(dataCessacaoImpedimento);
  d.setDate(d.getDate() + SEMANAS_READAPTACAO_MINIMAS * 7);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function agendamentoRespeitaReadaptacao(
  dataCessacaoImpedimento: Date | string | number,
  dataAgendada: Date | string | number,
): boolean {
  const min = dataMinimaAgendamentoAposImpedimento(dataCessacaoImpedimento).getTime();
  const ag =
    dataAgendada instanceof Date
      ? dataAgendada.getTime()
      : new Date(dataAgendada).getTime();
  return ag >= min;
}

export function rotuloPrazoTafAnual(ano?: number): string {
  const y = ano ?? new Date().getFullYear();
  return `TAF-a obrigatório até 20/10/${y} (§5.2.1)`;
}
