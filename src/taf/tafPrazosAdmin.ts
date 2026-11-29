/**
 * Prazos administrativos do TAF-a (CGCFN-108 Rev. 2 §5.2.5–5.2.6).
 * Não alteram cálculo de nota — só metadados e checagem de prazo.
 */

export const PRAZO_RECURSO_DIAS = 14;
export const PRAZO_PROTESTO_MINUTOS = 60;

export type TipoEventoAdminTaf = 'recurso' | 'protesto';

export type StatusEventoAdminTaf =
  | 'solicitado'
  | 'aplicado'
  | 'expirado'
  | 'cancelado';

export type TafEventoAdmin = {
  tipo: TipoEventoAdminTaf;
  /** ISO — momento da solicitação. */
  solicitadoEm: string;
  /** ISO — limite para nova aplicação / repetição. */
  prazoLimiteEm: string;
  motivo?: string;
  status: StatusEventoAdminTaf;
};

function asDate(value: Date | string | number): Date {
  if (value instanceof Date) return new Date(value.getTime());
  return new Date(value);
}

/** Limite do recurso: até 2 semanas após a primeira aplicação. */
export function prazoLimiteRecurso(dataPrimeiraAplicacao: Date | string | number): Date {
  const d = asDate(dataPrimeiraAplicacao);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + PRAZO_RECURSO_DIAS);
  d.setHours(23, 59, 59, 999);
  return d;
}

/** Limite do protesto: 60 minutos após o término das baterias da prova. */
export function prazoLimiteProtesto(terminoBaterias: Date | string | number): Date {
  const d = asDate(terminoBaterias);
  return new Date(d.getTime() + PRAZO_PROTESTO_MINUTOS * 60_000);
}

export function eventoDentroDoPrazo(
  evento: Pick<TafEventoAdmin, 'prazoLimiteEm' | 'status'>,
  agora: Date | string | number = new Date(),
): boolean {
  if (evento.status === 'cancelado' || evento.status === 'expirado') return false;
  return asDate(agora).getTime() <= asDate(evento.prazoLimiteEm).getTime();
}

export function criarEventoRecurso(opts: {
  dataPrimeiraAplicacao: Date | string | number;
  solicitadoEm?: Date | string | number;
  motivo?: string;
}): TafEventoAdmin {
  const solicitado = asDate(opts.solicitadoEm ?? new Date());
  return {
    tipo: 'recurso',
    solicitadoEm: solicitado.toISOString(),
    prazoLimiteEm: prazoLimiteRecurso(opts.dataPrimeiraAplicacao).toISOString(),
    ...(opts.motivo?.trim() ? { motivo: opts.motivo.trim() } : {}),
    status: 'solicitado',
  };
}

export function criarEventoProtesto(opts: {
  terminoBaterias: Date | string | number;
  solicitadoEm?: Date | string | number;
  motivo?: string;
}): TafEventoAdmin {
  const solicitado = asDate(opts.solicitadoEm ?? new Date());
  return {
    tipo: 'protesto',
    solicitadoEm: solicitado.toISOString(),
    prazoLimiteEm: prazoLimiteProtesto(opts.terminoBaterias).toISOString(),
    ...(opts.motivo?.trim() ? { motivo: opts.motivo.trim() } : {}),
    status: 'solicitado',
  };
}

export function rotuloTipoEventoAdmin(tipo: TipoEventoAdminTaf): string {
  return tipo === 'recurso' ? 'Recurso (nova aplicação)' : 'Protesto (repetição)';
}

export function rotuloPrazoEventoAdmin(evento: TafEventoAdmin, agora = new Date()): string {
  const limite = asDate(evento.prazoLimiteEm);
  const ok = eventoDentroDoPrazo(evento, agora);
  const dd = String(limite.getDate()).padStart(2, '0');
  const mm = String(limite.getMonth() + 1).padStart(2, '0');
  const yyyy = limite.getFullYear();
  const hh = String(limite.getHours()).padStart(2, '0');
  const mi = String(limite.getMinutes()).padStart(2, '0');
  const quando = `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
  return ok ? `Dentro do prazo até ${quando}` : `Prazo encerrado em ${quando}`;
}
