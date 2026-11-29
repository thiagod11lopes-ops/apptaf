import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { KeyRound, ShieldCheck } from 'lucide-react-native';
import { ModernModal } from '../sismav/ModernModal';
import { PressableScale } from '../premium/PressableScale';
import { PasswordInput } from './PasswordInput';
import { useTheme } from '../../contexts/ThemeContext';
import {
  NEW_BANK_PASSWORD_WRONG_MESSAGE,
  verifyNewBankCreationPassword,
} from '../../services/supabase/newBankCreationPassword';

type Props = {
  visible: boolean;
  onAuthorized: () => void;
  onCancel: () => void;
};

export function SenhaCriacaoBancoModal({ visible, onAuthorized, onCancel }: Props) {
  const { theme, isDark } = useTheme();
  const t = theme.tokens;
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setPassword('');
      setErro(null);
      setLoading(false);
    }
  }, [visible]);

  const submit = async () => {
    setErro(null);
    if (!password.trim()) {
      setErro('Informe a senha de autorização.');
      return;
    }
    setLoading(true);
    try {
      const ok = await verifyNewBankCreationPassword(password);
      if (!ok) {
        setErro(NEW_BANK_PASSWORD_WRONG_MESSAGE);
        return;
      }
      setPassword('');
      onAuthorized();
    } catch {
      setErro(NEW_BANK_PASSWORD_WRONG_MESSAGE);
    } finally {
      setLoading(false);
    }
  };

  const footer = useMemo(
    () => (
      <View style={styles.footerCol}>
        <PressableScale
          onPress={() => void submit()}
          disabled={loading}
          style={styles.btnPrimaryOuter}
          accessibilityRole="button"
          accessibilityLabel="Confirmar senha e continuar"
        >
          <LinearGradient
            colors={[...t.gradientPrimaryBtn]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.btnPrimary,
              Platform.OS === 'web'
                ? ({ boxShadow: '0 10px 28px rgba(37, 99, 235, 0.35)' } as object)
                : { elevation: 6 },
              loading ? { opacity: 0.7 } : null,
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <ShieldCheck size={18} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.btnPrimaryText}>Confirmar e continuar</Text>
              </>
            )}
          </LinearGradient>
        </PressableScale>
        <PressableScale
          onPress={onCancel}
          disabled={loading}
          style={[
            styles.btnGhost,
            {
              borderColor: theme.border,
              opacity: loading ? 0.5 : 1,
              backgroundColor: isDark ? 'rgba(15,23,42,0.35)' : 'rgba(248,250,252,0.9)',
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Cancelar"
        >
          <Text style={[styles.btnGhostText, { color: theme.textSecondary }]}>Cancelar</Text>
        </PressableScale>
      </View>
    ),
    [isDark, loading, onCancel, password, t.gradientPrimaryBtn, theme.border, theme.textSecondary],
  );

  return (
    <ModernModal
      visible={visible}
      onClose={loading ? () => undefined : onCancel}
      dismissable={!loading}
      title="Autorização do desenvolvedor"
      icon={<KeyRound size={20} color="#FFFFFF" strokeWidth={2.2} />}
      footer={footer}
      maxBodyHeight={360}
    >
      <View style={styles.body}>
        <Text style={[styles.lead, { color: theme.text }]}>
          Para cadastrar um novo banco, informe a senha de autorização do sistema.
        </Text>
        <PasswordInput
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (erro) setErro(null);
          }}
          placeholder="Senha de autorização"
          autoComplete="off"
          textContentType="password"
        />
        {erro ? (
          <Text style={[styles.erro, { color: theme.loss }]} accessibilityLiveRegion="polite">
            {erro}
          </Text>
        ) : null}
        <Text style={[styles.hint, { color: theme.textMuted }]}>
          Esta senha é definida pelo desenvolvedor e fica armazenada no banco de dados do sistema.
        </Text>
      </View>
    </ModernModal>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 12,
    paddingBottom: 4,
  },
  lead: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
  },
  hint: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  erro: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  footerCol: {
    width: '100%',
    gap: 8,
  },
  btnPrimaryOuter: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
  },
  btnPrimary: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  btnGhost: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnGhostText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
