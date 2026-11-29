import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import {
  type NormaCgcfn108Selecao,
  rotuloHintNormaSelecao,
  rotuloNormaCgcfn108Selecao,
} from '../../../taf/anoBaseTaf';
import { PREMIUM } from '../../../theme/premium';

type Props = {
  /** Norma escolhida (Rev. 2 ou anterior). */
  value: NormaCgcfn108Selecao;
  onChange: (norma: NormaCgcfn108Selecao) => void;
  /** Ano-base derivado (automático na Rev. 2) — só para o hint. */
  anoBaseDerivado?: number;
  /** Sobrescreve o hint padrão. */
  hint?: string;
};

const OPCOES: NormaCgcfn108Selecao[] = ['rev2', 'anterior'];

/**
 * Seletor profissional: norma CGCFN-108 (não lista de anos).
 * O ano-base da Rev. 2 vem do ano civil automático.
 */
export function AnoBaseTafSeletor({ value, onChange, anoBaseDerivado, hint }: Props) {
  const { theme } = useTheme();
  const ts = theme.textStyles;
  const hintText = hint ?? rotuloHintNormaSelecao(value, anoBaseDerivado);

  return (
    <View style={styles.wrap}>
      <Text style={[ts.caption, { color: theme.textMuted, fontWeight: '700' }]}>
        Norma de avaliação
      </Text>
      <View style={styles.chips}>
        {OPCOES.map((norma) => {
          const selected = norma === value;
          return (
            <Pressable
              key={norma}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(norma)}
              style={[
                styles.chip,
                {
                  flex: 1,
                  borderColor: selected ? theme.primary : theme.border,
                  backgroundColor: selected
                    ? theme.isDark
                      ? 'rgba(99,102,241,0.22)'
                      : 'rgba(99,102,241,0.12)'
                    : theme.backgroundSecondary,
                },
              ]}
            >
              <Text
                style={[
                  ts.caption,
                  {
                    color: selected ? theme.primary : theme.textSecondary,
                    fontWeight: '800',
                    textAlign: 'center',
                  },
                ]}
              >
                {rotuloNormaCgcfn108Selecao(norma)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {hintText ? (
        <Text style={[ts.caption, { color: theme.textMuted, lineHeight: 16 }]}>{hintText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8, marginBottom: 4 },
  chips: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  chip: {
    borderWidth: 1,
    borderRadius: PREMIUM.radiusMd,
    paddingHorizontal: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
