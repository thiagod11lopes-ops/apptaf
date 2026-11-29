/** Provas disponíveis na aplicação ao vivo do TAF. */
export type TipoProvaTAF =
  | 'corrida'
  | 'natacao'
  | 'permanencia'
  | 'caminhada'
  | 'natacao_450'
  | 'flexao_barra'
  | 'flexao_solo'
  | 'abdominal_remador'
  | 'abdominal_prancha';

export type TipoProvaTafPadrao =
  | 'corrida'
  | 'natacao'
  | 'permanencia'
  | 'caminhada'
  | 'natacao_450';

/** Modalidades de distância Armada (excludentes entre si). */
export type ModalidadeDistanciaArmada = 'corrida' | 'caminhada' | 'natacao_450';

export type TipoProvaTafNavalExtra =
  | 'flexao_barra'
  | 'flexao_solo'
  | 'abdominal_remador'
  | 'abdominal_prancha';

export function isProvaComVoltas(tipo: TipoProvaTAF | null): boolean {
  return tipo === 'corrida' || tipo === 'caminhada';
}

export function isProvaComRepeticoes(tipo: TipoProvaTAF | null): boolean {
  return tipo === 'flexao_barra' || tipo === 'flexao_solo' || tipo === 'abdominal_remador';
}

/** Natação 50 m ou 450 m — cronômetro no formato de natação. */
export function isProvaNatacaoCronometro(tipo: TipoProvaTAF | null): boolean {
  return tipo === 'natacao' || tipo === 'natacao_450';
}

export function isModalidadeDistanciaArmada(
  tipo: TipoProvaTAF | null,
): tipo is ModalidadeDistanciaArmada {
  return tipo === 'corrida' || tipo === 'caminhada' || tipo === 'natacao_450';
}

export function isProvaComCronometro(tipo: TipoProvaTAF | null): boolean {
  return (
    tipo === 'corrida' ||
    tipo === 'natacao' ||
    tipo === 'natacao_450' ||
    tipo === 'caminhada' ||
    tipo === 'abdominal_prancha'
  );
}

/**
 * Provas que, sem `normaTaf` explícita, indicam sessão CFN.
 * Prancha deixou de ser exclusiva: Armada ≥2027 também aplica (normaTaf gravada).
 * Legado sem normaTaf + prancha → ainda cai em CFN via fallback em `inferNormaSessao`.
 */
export function isProvaNavalExclusiva(tipo: TipoProvaTAF | null): boolean {
  return (
    tipo === 'flexao_barra' ||
    tipo === 'flexao_solo' ||
    tipo === 'abdominal_remador' ||
    tipo === 'abdominal_prancha'
  );
}

export function tituloProvaTaf(
  tipo: TipoProvaTAF | null,
  modoTafNaval: boolean,
  opts?: { anoBaseTaf?: number | null },
): string {
  if (!tipo) return 'Prova';
  if (tipo === 'corrida') return modoTafNaval ? 'Corrida 3200 m' : 'Corrida';
  if (tipo === 'natacao') return modoTafNaval ? 'Natação 100 m' : 'Natação';
  if (tipo === 'natacao_450') return 'Natação 450 m';
  if (tipo === 'permanencia') return 'Permanência';
  if (tipo === 'caminhada') return 'Caminhada';
  if (tipo === 'flexao_barra') return 'Flexão na barra';
  if (tipo === 'flexao_solo') return 'Flexão no solo';
  if (tipo === 'abdominal_remador') return 'Abdominal remador';
  if (tipo === 'abdominal_prancha') {
    if ((opts?.anoBaseTaf ?? 0) >= 2027) return 'Prancha isométrica';
    if (modoTafNaval) return 'Prancha (alternativa)';
    return 'Abdominal prancha';
  }
  return 'Prova';
}

export function labelAtletaProva(tipo: TipoProvaTAF | null): string {
  if (tipo === 'natacao' || tipo === 'natacao_450') return 'Nadador';
  if (tipo === 'permanencia') return 'Militar';
  if (tipo === 'caminhada') return 'Caminhante';
  if (tipo === 'flexao_barra' || tipo === 'flexao_solo') return 'Militar';
  if (tipo === 'abdominal_remador' || tipo === 'abdominal_prancha') return 'Militar';
  return 'Corredor';
}
