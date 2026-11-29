import type { NavigatorScreenParams } from '@react-navigation/native';
import type { AplicadorAssinaturaResumo } from '../types/aplicadorAssinatura';
import type { TafEventoAdmin } from '../taf/tafPrazosAdmin';

export type ResultadoCorridaItem = {
  corredor: number;
  nome: string;
  tempoMs: number;
  nip: string;
  /** ID do militar no pré-cadastro (acompanha o resultado e o PDF). */
  idMilitar?: string;
  prova?:
    | 'corrida'
    | 'natacao'
    | 'permanencia'
    | 'caminhada'
    | 'natacao_450'
    | 'flexao_barra'
    | 'flexao_solo'
    | 'abdominal_remador'
    | 'abdominal_prancha';
  /** Repetições ou tempo textual (provas FN). */
  desempenhoTexto?: string;
  notaTexto?: string;
  noraTexto?: string;
  reprovacaoTexto?: string;
  rubricaCandidato?: string;
  rubricaCandidatoSvg?: string;
  /** Corrida/natação: desistência = REPROVADO sem tempo. */
  desistencia?: boolean;
  /** Corrida: voltas marcadas no momento da desistência (nota REP. (n VOLTA/VOLTAS)). */
  voltasDesistencia?: number;
  /**
   * Metadado administrativo (§5.2.5 recurso / §5.2.6 protesto).
   * Não altera o cálculo de nota; o resultado vigente permanece o da repetição/aplicação.
   */
  eventoAdmin?: TafEventoAdmin;
};

/** Abas principais (keep-alive). */
export type MainTabParamList = {
  Home: undefined;
  Cadastro: { abrirPlanilhaIncompletos?: boolean } | undefined;
  AplicarTAF: undefined;
  Resultados: undefined;
  Estatisticas: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Normas: undefined;
  AplicacaoTAF: undefined;
  CadastroAplicador: undefined;
  Configuracoes: undefined;
  Login: undefined;
  CadastrarResultados: {
    resultados: ResultadoCorridaItem[];
    returnTo?: AppRouteName;
    aplicadorAssinatura?: AplicadorAssinaturaResumo;
  };
  /** Página pública de agendamento (acessível sem login). */
  AgendamentoPublico: undefined;
};

/** Rotas usadas pela chrome (barra/sidebar) e navigateTab. */
export type AppRouteName = keyof MainTabParamList | keyof RootStackParamList;

export const MAIN_TAB_ROUTES: ReadonlySet<keyof MainTabParamList> = new Set([
  'Home',
  'Cadastro',
  'AplicarTAF',
  'Resultados',
  'Estatisticas',
]);

export function isMainTabRoute(name: string): name is keyof MainTabParamList {
  return MAIN_TAB_ROUTES.has(name as keyof MainTabParamList);
}
