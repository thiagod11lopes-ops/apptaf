import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { PREMIUM } from '../theme/premium';
import { getUiColors } from '../theme/uiColors';
import {
  CONSULTA_ASPECTO_MILITAR,
  CONSULTA_AUDITORIA,
  CONSULTA_TAF_ESP,
  CONSULTA_TAF_I,
  CONSULTA_TFM,
  type BlocoConsultaNorma,
} from '../data/normasConsultaExtra';
import {
  MOTIVOS_ADIAMENTO_TAF,
  rotuloPrazoTafAnual,
  SEMANAS_READAPTACAO_MINIMAS,
} from '../taf/tafCalendarioAdmin';
import {
  DELTA_DISCREPANCIA_AUDITORIA,
  RESUMO_AUDITORIA_TAF,
} from '../taf/tafAuditoriaHelpers';
import { PERFIS_TAF_I } from '../taf/tafIngressoIndices';
import { PRAZOS_TAF_ESP, RESUMO_TAF_ESP } from '../taf/tafEspecialResumo';
import { formatSecToMmss } from '../taf/armadaLimitesHelpers';

type AbaExtra =
  | 'calendario'
  | 'tfm'
  | 'aspecto'
  | 'auditoria'
  | 'tafi'
  | 'tafesp';

const ABAS: { id: AbaExtra; label: string }[] = [
  { id: 'calendario', label: 'Prazos' },
  { id: 'tfm', label: 'TFM' },
  { id: 'aspecto', label: 'Aspecto' },
  { id: 'auditoria', label: 'Auditoria' },
  { id: 'tafi', label: 'TAF-i' },
  { id: 'tafesp', label: 'TAF-Esp' },
];

function BlocoLista({ bloco }: { bloco: BlocoConsultaNorma }) {
  const { theme } = useTheme();
  const ts = theme.textStyles;
  return (
    <View style={styles.bloco}>
      <Text style={[ts.label, { color: theme.primary, marginBottom: 8 }]}>{bloco.titulo}</Text>
      {bloco.itens.map((item) => (
        <Text
          key={item.slice(0, 48)}
          style={[ts.bodySecondary, { color: theme.text, lineHeight: 20, marginBottom: 8 }]}
        >
          • {item}
        </Text>
      ))}
    </View>
  );
}

function fmtIndice(sec: number): string {
  return formatSecToMmss(sec);
}

export function NormasConsultaExtraPanel() {
  const { theme } = useTheme();
  const ts = theme.textStyles;
  const ui = useMemo(() => getUiColors(theme), [theme]);
  const [aba, setAba] = useState<AbaExtra>('calendario');

  return (
    <View style={styles.wrap}>
      <Text style={[ts.caption, { color: theme.textMuted, marginBottom: 8, lineHeight: 18 }]}>
        Etapa 7 — consulta dos capítulos fora do núcleo do TAF-a (TFM, Aspecto Militar, auditoria,
        TAF-i e TAF-Esp).
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
      >
        {ABAS.map((tab) => {
          const active = aba === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setAba(tab.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                styles.tab,
                {
                  backgroundColor: active ? theme.primary : ui.surface,
                  borderColor: active ? theme.primary : theme.borderSubtle,
                },
              ]}
            >
              <Text
                style={[
                  styles.tabLabel,
                  { color: active ? '#FFFFFF' : theme.textSecondary },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.backgroundSecondary, borderColor: theme.borderSubtle },
        ]}
      >
        {aba === 'calendario' ? (
          <View>
            <Text style={[ts.label, { color: theme.primary, marginBottom: 8 }]}>
              {rotuloPrazoTafAnual()}
            </Text>
            <Text style={[ts.bodySecondary, { color: theme.text, lineHeight: 20, marginBottom: 10 }]}>
              • Agendamento após impedimento: mínimo de {SEMANAS_READAPTACAO_MINIMAS} semanas de
              readaptação (§5.2.8).
            </Text>
            <Text style={[ts.caption, { color: theme.textMuted, marginBottom: 6 }]}>
              Motivos justificados de adiamento (§5.2.7)
            </Text>
            {MOTIVOS_ADIAMENTO_TAF.map((m) => (
              <Text
                key={m.id}
                style={[ts.bodySecondary, { color: theme.text, lineHeight: 20, marginBottom: 6 }]}
              >
                • {m.label} ({m.ref})
              </Text>
            ))}
          </View>
        ) : null}

        {aba === 'tfm' ? <BlocoLista bloco={CONSULTA_TFM} /> : null}
        {aba === 'aspecto' ? <BlocoLista bloco={CONSULTA_ASPECTO_MILITAR} /> : null}

        {aba === 'auditoria' ? (
          <View>
            <BlocoLista bloco={CONSULTA_AUDITORIA} />
            <Text style={[ts.caption, { color: theme.textMuted, marginTop: 4, marginBottom: 6 }]}>
              Limiar de discrepância: {DELTA_DISCREPANCIA_AUDITORIA} pontos
            </Text>
            {RESUMO_AUDITORIA_TAF.map((t) => (
              <Text
                key={t.slice(0, 40)}
                style={[ts.bodySecondary, { color: theme.text, lineHeight: 20, marginBottom: 6 }]}
              >
                • {t}
              </Text>
            ))}
          </View>
        ) : null}

        {aba === 'tafi' ? (
          <View>
            <BlocoLista bloco={CONSULTA_TAF_I} />
            {PERFIS_TAF_I.map((p) => (
              <View key={p.id} style={styles.perfilBox}>
                <Text style={[ts.caption, { color: theme.primary, fontWeight: '800' }]}>
                  {p.ref} — {p.label}
                </Text>
                <Text style={[ts.bodySecondary, { color: theme.text, marginTop: 4, lineHeight: 18 }]}>
                  M: corrida {p.masculino.corridaDistanciaM} m ≤{' '}
                  {fmtIndice(p.masculino.corridaMaxSec)}; natação {p.masculino.natacaoDistanciaM} m ≤{' '}
                  {fmtIndice(p.masculino.natacaoMaxSec)}
                  {p.masculino.flexaoBarraMin != null
                    ? `; barra ≥ ${p.masculino.flexaoBarraMin}`
                    : ''}
                  {p.masculino.flexaoSoloMin != null
                    ? `; solo ≥ ${p.masculino.flexaoSoloMin}`
                    : ''}
                  {p.masculino.abdominalMin != null
                    ? `; abdominal ≥ ${p.masculino.abdominalMin}`
                    : ''}
                </Text>
                <Text style={[ts.bodySecondary, { color: theme.text, marginTop: 2, lineHeight: 18 }]}>
                  F: corrida {p.feminino.corridaDistanciaM} m ≤{' '}
                  {fmtIndice(p.feminino.corridaMaxSec)}; natação {p.feminino.natacaoDistanciaM} m ≤{' '}
                  {fmtIndice(p.feminino.natacaoMaxSec)}
                  {p.feminino.isometriaBarraMinSec != null
                    ? `; isometria ≥ ${p.feminino.isometriaBarraMinSec}s`
                    : ''}
                  {p.feminino.flexaoSoloMin != null
                    ? `; solo ≥ ${p.feminino.flexaoSoloMin}`
                    : ''}
                  {p.feminino.abdominalMin != null
                    ? `; abdominal ≥ ${p.feminino.abdominalMin}`
                    : ''}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {aba === 'tafesp' ? (
          <View>
            <BlocoLista bloco={CONSULTA_TAF_ESP} />
            {RESUMO_TAF_ESP.map((t) => (
              <Text
                key={t.slice(0, 40)}
                style={[ts.bodySecondary, { color: theme.text, lineHeight: 20, marginBottom: 6 }]}
              >
                • {t}
              </Text>
            ))}
            <Text style={[ts.caption, { color: theme.textMuted, marginTop: 8, marginBottom: 6 }]}>
              Cinemática CEFAN
            </Text>
            {PRAZOS_TAF_ESP.map((p) => (
              <Text
                key={p.prazo}
                style={[ts.bodySecondary, { color: theme.text, lineHeight: 20, marginBottom: 6 }]}
              >
                • {p.prazo}: {p.acao}
              </Text>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 8 },
  tabsRow: { gap: 8, paddingBottom: 10 },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: PREMIUM.radiusMd,
    borderWidth: 1,
  },
  tabLabel: { fontSize: 12, fontWeight: '800' },
  card: {
    borderWidth: 1,
    borderRadius: PREMIUM.radiusLg,
    padding: 14,
  },
  bloco: { marginBottom: 4 },
  perfilBox: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(148,163,184,0.35)',
  },
});
