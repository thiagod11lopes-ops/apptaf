/**
 * Índices mínimos do TAF-i (CGCFN-108 Rev. 2 §9.6).
 * Etapa 7 — consulta / checagem eliminatória de referência (não é o motor do TAF-a).
 */

export type SexoTafI = 'M' | 'F';

export type GrupoTafI =
  | 'saude_eng_cpa_cap'
  | 'qc_armada_fn'
  | 'escola_naval_efomm_eam'
  | 'capelaes'
  | 'colegio_naval'
  | 'praca_fn_soldado'
  | 'praca_fn_musico';

export type IndiceTempoTafI = {
  corridaMaxSec: number;
  corridaDistanciaM: 2400 | 3200;
  natacaoMaxSec: number;
  natacaoDistanciaM: 25 | 50;
};

export type IndiceExtraCfnTafI = {
  flexaoBarraMin?: number;
  isometriaBarraMinSec?: number;
  flexaoSoloMin?: number;
  flexaoSoloApoios?: 4 | 6;
  abdominalMin?: number;
};

export type PerfilTafI = {
  id: GrupoTafI;
  label: string;
  ref: string;
  masculino: IndiceTempoTafI & IndiceExtraCfnTafI;
  feminino: IndiceTempoTafI & IndiceExtraCfnTafI;
};

function mmss(min: number, sec = 0): number {
  return min * 60 + sec;
}

export const PERFIS_TAF_I: readonly PerfilTafI[] = [
  {
    id: 'saude_eng_cpa_cap',
    label: 'Saúde / Engenheiros / QC Intendentes / Quadro Técnico / CPA / CAP',
    ref: '§9.6.1',
    masculino: {
      corridaDistanciaM: 2400,
      corridaMaxSec: mmss(16),
      natacaoDistanciaM: 25,
      natacaoMaxSec: mmss(0, 50),
    },
    feminino: {
      corridaDistanciaM: 2400,
      corridaMaxSec: mmss(17),
      natacaoDistanciaM: 25,
      natacaoMaxSec: mmss(1),
    },
  },
  {
    id: 'qc_armada_fn',
    label: 'QC Oficiais da Armada e Oficiais Fuzileiros Navais',
    ref: '§9.6.2',
    masculino: {
      corridaDistanciaM: 2400,
      corridaMaxSec: mmss(14, 30),
      natacaoDistanciaM: 50,
      natacaoMaxSec: mmss(1, 30),
    },
    feminino: {
      corridaDistanciaM: 2400,
      corridaMaxSec: mmss(16),
      natacaoDistanciaM: 50,
      natacaoMaxSec: mmss(2, 20),
    },
  },
  {
    id: 'escola_naval_efomm_eam',
    label: 'Escola Naval / EFOMM / Escolas de Aprendizes-Marinheiros',
    ref: '§9.6.3',
    masculino: {
      corridaDistanciaM: 2400,
      corridaMaxSec: mmss(14, 30),
      natacaoDistanciaM: 50,
      natacaoMaxSec: mmss(1, 30),
    },
    feminino: {
      corridaDistanciaM: 2400,
      corridaMaxSec: mmss(16),
      natacaoDistanciaM: 50,
      natacaoMaxSec: mmss(2, 20),
    },
  },
  {
    id: 'capelaes',
    label: 'Quadro de Capelães Navais',
    ref: '§9.6.4',
    masculino: {
      corridaDistanciaM: 2400,
      corridaMaxSec: mmss(17),
      natacaoDistanciaM: 25,
      natacaoMaxSec: mmss(1),
    },
    feminino: {
      corridaDistanciaM: 2400,
      corridaMaxSec: mmss(18, 30),
      natacaoDistanciaM: 25,
      natacaoMaxSec: mmss(1, 30),
    },
  },
  {
    id: 'colegio_naval',
    label: 'Colégio Naval',
    ref: '§9.6.5',
    masculino: {
      corridaDistanciaM: 2400,
      corridaMaxSec: mmss(16),
      natacaoDistanciaM: 25,
      natacaoMaxSec: mmss(0, 50),
    },
    feminino: {
      corridaDistanciaM: 2400,
      corridaMaxSec: mmss(17),
      natacaoDistanciaM: 25,
      natacaoMaxSec: mmss(1),
    },
  },
  {
    id: 'praca_fn_soldado',
    label: 'Praças FN — Curso de Formação de Soldados (C-FSD)',
    ref: '§9.6.6 a)',
    masculino: {
      corridaDistanciaM: 3200,
      corridaMaxSec: mmss(18, 30),
      natacaoDistanciaM: 50,
      natacaoMaxSec: mmss(1, 30),
      flexaoBarraMin: 3,
      flexaoSoloMin: 12,
      flexaoSoloApoios: 4,
      abdominalMin: 30,
    },
    feminino: {
      corridaDistanciaM: 3200,
      corridaMaxSec: mmss(20, 30),
      natacaoDistanciaM: 50,
      natacaoMaxSec: mmss(2, 20),
      isometriaBarraMinSec: 30,
      flexaoSoloMin: 10,
      flexaoSoloApoios: 6,
      abdominalMin: 26,
    },
  },
  {
    id: 'praca_fn_musico',
    label: 'Praças FN — Músicos (C-FSG-MU)',
    ref: '§9.6.6 b)',
    masculino: {
      corridaDistanciaM: 3200,
      corridaMaxSec: mmss(19, 30),
      natacaoDistanciaM: 50,
      natacaoMaxSec: mmss(1, 30),
    },
    feminino: {
      corridaDistanciaM: 3200,
      corridaMaxSec: mmss(21, 30),
      natacaoDistanciaM: 50,
      natacaoMaxSec: mmss(2, 20),
    },
  },
] as const;

export function perfilTafI(id: GrupoTafI): PerfilTafI {
  const p = PERFIS_TAF_I.find((x) => x.id === id);
  if (!p) throw new Error(`Grupo TAF-i desconhecido: ${id}`);
  return p;
}

export function indicesTafIPorSexo(id: GrupoTafI, sexo: SexoTafI): IndiceTempoTafI & IndiceExtraCfnTafI {
  const p = perfilTafI(id);
  return sexo === 'F' ? p.feminino : p.masculino;
}

export type DesempenhoTafI = {
  corridaSec?: number | null;
  natacaoSec?: number | null;
  flexaoBarra?: number | null;
  isometriaBarraSec?: number | null;
  flexaoSolo?: number | null;
  abdominal?: number | null;
};

export type ItemAvaliacaoTafI = {
  prova: string;
  ok: boolean;
  exigido: string;
  obtido: string;
};

export type ResultadoAvaliacaoTafI = {
  aprovado: boolean;
  itens: ItemAvaliacaoTafI[];
};

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Avalia se o desempenho atinge os mínimos do grupo (eliminatório). */
export function avaliarTafI(
  grupo: GrupoTafI,
  sexo: SexoTafI,
  desempenho: DesempenhoTafI,
): ResultadoAvaliacaoTafI {
  const idx = indicesTafIPorSexo(grupo, sexo);
  const itens: ItemAvaliacaoTafI[] = [];

  if (desempenho.corridaSec != null && Number.isFinite(desempenho.corridaSec)) {
    const ok = desempenho.corridaSec <= idx.corridaMaxSec;
    itens.push({
      prova: `Corrida ${idx.corridaDistanciaM} m`,
      ok,
      exigido: `≤ ${fmtSec(idx.corridaMaxSec)}`,
      obtido: fmtSec(desempenho.corridaSec),
    });
  }

  if (desempenho.natacaoSec != null && Number.isFinite(desempenho.natacaoSec)) {
    const ok = desempenho.natacaoSec <= idx.natacaoMaxSec;
    itens.push({
      prova: `Natação ${idx.natacaoDistanciaM} m`,
      ok,
      exigido: `≤ ${fmtSec(idx.natacaoMaxSec)}`,
      obtido: fmtSec(desempenho.natacaoSec),
    });
  }

  if (idx.flexaoBarraMin != null && desempenho.flexaoBarra != null) {
    const ok = desempenho.flexaoBarra >= idx.flexaoBarraMin;
    itens.push({
      prova: 'Flexão na barra',
      ok,
      exigido: `≥ ${idx.flexaoBarraMin}`,
      obtido: String(desempenho.flexaoBarra),
    });
  }

  if (idx.isometriaBarraMinSec != null && desempenho.isometriaBarraSec != null) {
    const ok = desempenho.isometriaBarraSec >= idx.isometriaBarraMinSec;
    itens.push({
      prova: 'Isometria na barra',
      ok,
      exigido: `≥ ${idx.isometriaBarraMinSec}s`,
      obtido: `${desempenho.isometriaBarraSec}s`,
    });
  }

  if (idx.flexaoSoloMin != null && desempenho.flexaoSolo != null) {
    const ok = desempenho.flexaoSolo >= idx.flexaoSoloMin;
    itens.push({
      prova: `Flexão no solo (${idx.flexaoSoloApoios ?? '?'} apoios)`,
      ok,
      exigido: `≥ ${idx.flexaoSoloMin}`,
      obtido: String(desempenho.flexaoSolo),
    });
  }

  if (idx.abdominalMin != null && desempenho.abdominal != null) {
    const ok = desempenho.abdominal >= idx.abdominalMin;
    itens.push({
      prova: 'Abdominal',
      ok,
      exigido: `≥ ${idx.abdominalMin}`,
      obtido: String(desempenho.abdominal),
    });
  }

  return {
    aprovado: itens.length > 0 && itens.every((i) => i.ok),
    itens,
  };
}
