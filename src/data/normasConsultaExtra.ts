/**
 * Conteúdo de consulta — Caps. TFM / Aspecto Militar / Auditoria / TAF-i / TAF-Esp.
 * Etapa 7: referência normativa no app (não é gestão operacional completa).
 */

export type BlocoConsultaNorma = {
  titulo: string;
  itens: string[];
};

export const CONSULTA_TFM: BlocoConsultaNorma = {
  titulo: 'TFM (Caps. 1–4) — visão de consulta',
  itens: [
    'O TFM prepara o militar para o TAF-a; a periodização e as turmas ficam a cargo da OM.',
    'O app registra presença TFM e aplica o TAF-a; não substitui o planejamento de treino da OM.',
    'Anexo D (Resultado Geral) prevê campos de início do Programa de TFM e dificuldades enfrentadas.',
    'Índices de pontuação do TAF-a: ver planilha §5.5 e seletor de norma (Rev. 2 / anterior) no Aplicar TAF.',
  ],
};

export const CONSULTA_ASPECTO_MILITAR: BlocoConsultaNorma = {
  titulo: 'Programa Aspecto Militar (Cap. 6)',
  itens: [
    'Avalia composição corporal e demais componentes da higidez além do TAF-a.',
    'Objetivo: mensurar e orientar melhoria/manutenção do aspecto militar (postura, apresentação, composição).',
    'Auditoria do Aspecto Militar acompanha a auditoria do TAF-a (Cap. 7), sob coordenação do CEFAN.',
    'Relatórios específicos: Anexos G (FN) e correlatos — fora do export D/E/F do Resultado Geral.',
  ],
};

export const CONSULTA_AUDITORIA: BlocoConsultaNorma = {
  titulo: 'Auditoria do TAF-a (Cap. 7)',
  itens: [
    'Método coordenado pelo CEFAN para validar conformidade e confiabilidade dos resultados das OM.',
    'Discrepância: ≥ 20 pontos abaixo do resultado da OM na mesma modalidade (§7.2.3).',
    'Resultado discrepante na auditoria substitui o TAF-a da OM (§7.2.5).',
    'Protesto na auditoria: repetição em até 60 minutos após as baterias.',
  ],
};

export const CONSULTA_TAF_I: BlocoConsultaNorma = {
  titulo: 'TAF-i — Ingresso (Cap. 9)',
  itens: [
    'Caráter eliminatório; índices mínimos no §9.6 (e no edital do concurso).',
    'Provas tipicamente: corrida (2400/3200 m), natação (25/50 m); CFN inclui força/abdominal conforme o quadro.',
    'Não cabe recurso no TAF-i (§9.4.6).',
    'Após o ingresso, o militar passa a cumprir o TAF-a (art. 5.5).',
  ],
};

export const CONSULTA_TAF_ESP: BlocoConsultaNorma = {
  titulo: 'TAF Especial (Cap. 10)',
  itens: [
    'Para comissão no exterior (≥ 6 meses) ou cargos de Comando/Direção.',
    'Não substitui o TAF-a corrente.',
    'Sem testes alternativos; dispensa a partir de 50 anos.',
    '2ª oportunidade em até 2 semanas em caso de reprovação/força maior.',
  ],
};
