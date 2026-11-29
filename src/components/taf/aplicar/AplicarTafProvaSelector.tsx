import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Waves,
  Timer,
  Dumbbell,
  Activity,
  Shield,
  type LucideIcon,
} from 'lucide-react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { getUiColors } from '../../../theme/uiColors';
import { PREMIUM } from '../../../theme/premium';
import { getAplicarTafGlass } from './aplicarTafTheme';
import { useAplicarTafLayout } from './useAplicarTafLayout';
import { CorridaRunnerIcon } from './CorridaRunnerIcon';
import type { TipoProvaTAF } from '../../../taf/tafProvaTypes';

type ProvaConfig = {
  id: TipoProvaTAF;
  label: string;
  icon: LucideIcon | 'corrida-runner';
  colors: [string, string];
};

const CORRIDA: ProvaConfig = {
  id: 'corrida',
  label: 'Corrida',
  icon: 'corrida-runner',
  colors: ['#2563eb', '#38bdf8'],
};
const NATACAO: ProvaConfig = {
  id: 'natacao',
  label: 'Natação',
  icon: Waves,
  colors: ['#0891b2', '#6366f1'],
};
const PERMANENCIA: ProvaConfig = {
  id: 'permanencia',
  label: 'Permanência',
  icon: Timer,
  colors: ['#7c3aed', '#4f46e5'],
};
const CAMINHADA: ProvaConfig = {
  id: 'caminhada',
  label: 'Caminhada',
  icon: Activity,
  colors: ['#059669', '#14b8a6'],
};
const NATACAO_450: ProvaConfig = {
  id: 'natacao_450',
  label: 'Natação 450 m',
  icon: Waves,
  colors: ['#0e7490', '#22d3ee'],
};

const CORRIDA_3200: ProvaConfig = {
  id: 'corrida',
  label: 'Corrida 3200 m',
  icon: 'corrida-runner',
  colors: ['#4a5c38', '#6b5c45'],
};
const NATACAO_100: ProvaConfig = {
  id: 'natacao',
  label: 'Natação 100 m',
  icon: Waves,
  colors: ['#3d4a28', '#5c4a32'],
};
const PERMANENCIA_NAVAL: ProvaConfig = {
  id: 'permanencia',
  label: 'Permanência',
  icon: Timer,
  colors: ['#556B2F', '#4a5530'],
};
const FLEXAO_BARRA: ProvaConfig = {
  id: 'flexao_barra',
  label: 'Flexão na barra',
  icon: Dumbbell,
  colors: ['#3a4d28', '#5a6b42'],
};
const FLEXAO_SOLO: ProvaConfig = {
  id: 'flexao_solo',
  label: 'Flexão no solo',
  icon: Dumbbell,
  colors: ['#4a5530', '#7a6344'],
};
const ABDOMINAL_REMADOR: ProvaConfig = {
  id: 'abdominal_remador',
  label: 'Abdominal remador',
  icon: Activity,
  colors: ['#2a3320', '#556B2F'],
};
const ABDOMINAL_PRANCHA_ALT: ProvaConfig = {
  id: 'abdominal_prancha',
  label: 'Prancha (alternativa)',
  icon: Shield,
  colors: ['#3d4a28', '#6b5842'],
};

const PRANCHA_ISOMETRICA_CFN: ProvaConfig = {
  id: 'abdominal_prancha',
  label: 'Prancha isométrica',
  icon: Shield,
  colors: ['#3d4a28', '#6b5842'],
};

const PRANCHA_ISOMETRICA_ARMADA: ProvaConfig = {
  id: 'abdominal_prancha',
  label: 'Prancha isométrica',
  icon: Shield,
  colors: ['#0f766e', '#14b8a6'],
};

const PROVA_ROWS_PADRAO: ProvaConfig[][] = [
  [CORRIDA, NATACAO],
  [PERMANENCIA, CAMINHADA],
];

function rowsNaval(opts: {
  incluirRemador: boolean;
  pranchaPadrao: boolean;
}): ProvaConfig[][] {
  const rows: ProvaConfig[][] = [
    [CORRIDA_3200, NATACAO_100],
    [PERMANENCIA_NAVAL, FLEXAO_BARRA],
  ];
  if (opts.incluirRemador) {
    rows.push([FLEXAO_SOLO, ABDOMINAL_REMADOR]);
    rows.push([ABDOMINAL_PRANCHA_ALT]);
  } else {
    rows.push([
      FLEXAO_SOLO,
      opts.pranchaPadrao ? PRANCHA_ISOMETRICA_CFN : ABDOMINAL_PRANCHA_ALT,
    ]);
  }
  return rows;
}

function rowsArmada(opts: {
  incluirPranchaArmada: boolean;
  incluirNatacao450: boolean;
  incluirCaminhada: boolean;
}): ProvaConfig[][] {
  const segunda: ProvaConfig[] = [PERMANENCIA];
  if (opts.incluirCaminhada) segunda.push(CAMINHADA);
  const rows: ProvaConfig[][] = [[CORRIDA, NATACAO], segunda];
  if (opts.incluirNatacao450) rows.push([NATACAO_450]);
  if (opts.incluirPranchaArmada) rows.push([PRANCHA_ISOMETRICA_ARMADA]);
  return rows;
}

type Props = {
  variant?: 'padrao' | 'naval';
  /** Armada ≥2027: inclui prancha isométrica (Anexo P). */
  incluirPranchaArmada?: boolean;
  /** Armada ≥2027: natação 450 m alternativa à corrida. */
  incluirNatacao450?: boolean;
  /** Armada ≤2031: caminhada 4.800 m (oculta após 2031). */
  incluirCaminhada?: boolean;
  /** CFN 2026: abdominal remador (oculto ≥2027). */
  incluirRemadorCfn?: boolean;
  /** CFN ≥2027: prancha isométrica como padrão. */
  pranchaCfnPadrao?: boolean;
  onSelect: (id: TipoProvaTAF) => void;
};

function ProvaTile({
  prova,
  onSelect,
  isNativeMobile,
  glass,
  ui,
  theme,
  fullWidth,
}: {
  prova: ProvaConfig;
  onSelect: (id: TipoProvaTAF) => void;
  isNativeMobile: boolean;
  glass: ReturnType<typeof getAplicarTafGlass>;
  ui: ReturnType<typeof getUiColors>;
  theme: ReturnType<typeof useTheme>['theme'];
  fullWidth?: boolean;
}) {
  const Icon = prova.icon !== 'corrida-runner' ? prova.icon : null;

  return (
    <TouchableOpacity
      accessibilityLabel={prova.label}
      activeOpacity={0.9}
      onPress={() => onSelect(prova.id)}
      style={[styles.tileWrap, fullWidth ? styles.tileWrapFull : null]}
    >
      <View
        style={[
          styles.tile,
          {
            backgroundColor: glass.bg,
            borderColor: glass.border,
            minHeight: isNativeMobile ? 100 : 108,
          },
          Platform.OS === 'web'
            ? ({ boxShadow: '0 8px 24px rgba(15,23,42,0.08)' } as object)
            : null,
        ]}
      >
        <LinearGradient
          colors={prova.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.iconBadge}
        >
          {Icon ? (
            <Icon size={22} color="#fff" strokeWidth={2.3} />
          ) : (
            <CorridaRunnerIcon size={22} color="#fff" strokeWidth={2.3} />
          )}
        </LinearGradient>
        <Text style={[styles.label, { color: ui.text }]}>{prova.label}</Text>
        <View
          style={[
            styles.arrow,
            { backgroundColor: theme.isDark ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.16)' },
          ]}
        >
          <Text style={[styles.arrowText, { color: theme.primary }]}>→</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function AplicarTafProvaSelector({
  variant = 'padrao',
  incluirPranchaArmada = false,
  incluirNatacao450 = false,
  incluirCaminhada = true,
  incluirRemadorCfn = true,
  pranchaCfnPadrao = false,
  onSelect,
}: Props) {
  const { theme } = useTheme();
  const ui = getUiColors(theme);
  const glass = getAplicarTafGlass(theme);
  const { isNativeMobile } = useAplicarTafLayout();
  const rows =
    variant === 'naval'
      ? rowsNaval({
          incluirRemador: incluirRemadorCfn,
          pranchaPadrao: pranchaCfnPadrao,
        })
      : rowsArmada({
          incluirPranchaArmada,
          incluirNatacao450,
          incluirCaminhada,
        });

  return (
    <View style={styles.grid}>
      {rows.map((row, rowIndex) => (
        <View key={`prova-row-${rowIndex}`} style={styles.row}>
          {row.map((prova) => (
            <ProvaTile
              key={`${prova.id}-${prova.label}`}
              prova={prova}
              onSelect={onSelect}
              isNativeMobile={isNativeMobile}
              glass={glass}
              ui={ui}
              theme={theme}
              fullWidth={row.length === 1}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  tileWrap: {
    flex: 1,
    minWidth: 0,
  },
  tileWrapFull: {
    flex: 1,
    maxWidth: '100%',
  },
  tile: {
    borderWidth: 1,
    borderRadius: PREMIUM.radiusLg,
    padding: 14,
    minHeight: 108,
    gap: 10,
    position: 'relative',
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  arrow: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    fontSize: 14,
    fontWeight: '900',
  },
});
