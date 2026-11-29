import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { ANOS_BASE_TAF_SELETOR } from '../../../taf/armadaPeriodoAno';
import { PREMIUM } from '../../../theme/premium';

type Props = {
  value: number;
  onChange: (ano: number) => void;
  /** Texto auxiliar sob o seletor. */
  hint?: string;
};

export function AnoBaseTafSeletor({ value, onChange, hint }: Props) {
  const { theme } = useTheme();
  const ts = theme.textStyles;

  return (
    <View style={styles.wrap}>
      <Text style={[ts.caption, { color: theme.textMuted, fontWeight: '700' }]}>
        Ano-base do TAF-a
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {ANOS_BASE_TAF_SELETOR.map((ano) => {
          const selected = ano === value;
          return (
            <Pressable
              key={ano}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(ano)}
              style={[
                styles.chip,
                {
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
                  },
                ]}
              >
                {ano}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {hint ? (
        <Text style={[ts.caption, { color: theme.textMuted, lineHeight: 16 }]}>{hint}</Text>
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 56,
    alignItems: 'center',
  },
});
