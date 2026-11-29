import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ShieldAlert, Trash2 } from 'lucide-react-native';
import { ModernModal } from '../sismav/ModernModal';
import { WipeSystemProgressModal } from '../WipeSystemProgressModal';
import { Button } from '../Button';
import { Card } from '../Card';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  ensureDatabaseBankCode,
  readCachedDatabaseBankCode,
} from '../../services/supabase/databaseRegistryCloud';
import { deleteAccountAndBank } from '../../services/supabase/deleteAccountAndBank';
import type { WipeProgressUpdate } from '../../services/wipeSystemData';
import { PREMIUM } from '../../theme/premium';

type Props = {
  onDeleted?: () => void;
};

/**
 * Conta → excluir conta Auth + banco BNC gerado (somente chefe).
 * Permanece montado durante a exclusão mesmo se a sessão Auth cair.
 */
export function ExcluirContaBancoBlock({ onDeleted }: Props) {
  const { theme } = useTheme();
  const ts = theme.textStyles;
  const { isAuthenticated, firebaseEnabled, isBoss, dataOwnerUid, logout, user } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [wipeProgress, setWipeProgress] = useState<WipeProgressUpdate | null>(null);
  const [wipeDone, setWipeDone] = useState(false);
  const [wipeError, setWipeError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [bankCodeSnapshot, setBankCodeSnapshot] = useState<string | null>(null);

  const bankCodeLive = useMemo(
    () => (isBoss ? readCachedDatabaseBankCode(dataOwnerUid) : null),
    [dataOwnerUid, isBoss],
  );
  const bankCode = bankCodeSnapshot ?? bankCodeLive;

  const fecharConfirm = useCallback(() => {
    if (loading || deleting) return;
    setConfirmOpen(false);
  }, [deleting, loading]);

  const abrirConfirm = useCallback(() => {
    setErro(null);
    setSuccessMessage(null);
    setWipeError(null);
    setWipeDone(false);
    setWipeProgress(null);
    const code = readCachedDatabaseBankCode(dataOwnerUid);
    if (code) setBankCodeSnapshot(code);
    setConfirmOpen(true);
    if (dataOwnerUid) {
      void ensureDatabaseBankCode(dataOwnerUid)
        .then((resolved) => {
          if (resolved) setBankCodeSnapshot(resolved);
        })
        .catch(() => undefined);
    }
  }, [dataOwnerUid]);

  const executar = useCallback(async () => {
    setConfirmOpen(false);
    setDeleting(true);
    setLoading(true);
    setErro(null);
    setWipeProgress(null);
    setWipeDone(false);
    setWipeError(null);
    setSuccessMessage(null);
    try {
      const result = await deleteAccountAndBank({ onProgress: setWipeProgress });
      if (result.bankCode) setBankCodeSnapshot(result.bankCode);
      const code = result.bankCode ? ` (${result.bankCode})` : '';
      const msg = `Conta e banco${code} excluídos. Você pode criar um novo banco ao cadastrar-se de novo.`;
      setSuccessMessage(msg);
      setWipeDone(true);
      onDeleted?.();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Não foi possível excluir a conta e o banco.';
      setErro(msg);
      setWipeError(msg);
    } finally {
      setLoading(false);
    }
  }, [onDeleted]);

  const fecharProgresso = useCallback(() => {
    const shouldLogout = wipeDone && !wipeError;
    setDeleting(false);
    setWipeProgress(null);
    setWipeDone(false);
    setWipeError(null);
    setLoading(false);
    setSuccessMessage(null);
    setBankCodeSnapshot(null);
    if (shouldLogout) {
      void logout().catch(() => undefined);
    }
  }, [logout, wipeDone, wipeError]);

  const inFlight = deleting || wipeDone || Boolean(wipeError);
  const showTrigger = Boolean(isAuthenticated && firebaseEnabled && isBoss);

  if (!showTrigger && !inFlight && !confirmOpen) {
    return null;
  }

  const codeLabel = bankCode ?? 'BNC (será removido)';

  const modals = (
    <>
      <ModernModal
        visible={confirmOpen}
        onClose={fecharConfirm}
        title="Excluir conta e banco?"
        icon={<Trash2 size={20} color="#FFFFFF" strokeWidth={2.2} />}
        footer={
          <View style={styles.footerRow}>
            <View style={styles.footerBtn}>
              <Button title="Cancelar" variant="outline" onPress={fecharConfirm} disabled={loading} />
            </View>
            <View style={styles.footerBtn}>
              <Button
                title="Excluir definitivamente"
                variant="danger"
                onPress={() => void executar()}
                loading={loading}
                disabled={loading}
              />
            </View>
          </View>
        }
      >
        <View style={styles.modalBody}>
          <Text style={[styles.message, { color: theme.text }]}>
            Confirma a exclusão da conta
            {user?.email ? <Text style={styles.strong}> {user.email}</Text> : null} e do banco{' '}
            <Text style={styles.strong}>{codeLabel}</Text>?
          </Text>
          <View style={[styles.listBox, { borderColor: theme.border, backgroundColor: theme.surface }]}>
            {[
              'Login (e-mail e senha) nesta conta',
              `Registro do banco ${codeLabel}`,
              'Cadastros, resultados e aplicadores na nuvem',
              'Dados locais neste aparelho',
              'E-mails autorizados deste banco',
            ].map((item) => (
              <Text key={item} style={[styles.listItem, { color: theme.textSecondary }]}>
                • {item}
              </Text>
            ))}
          </View>
          <Text style={[ts.caption, { color: theme.loss, lineHeight: 18 }]}>
            Esta ação é irreversível.
          </Text>
        </View>
      </ModernModal>

      <WipeSystemProgressModal
        visible={deleting}
        progress={wipeProgress}
        done={wipeDone}
        error={wipeError}
        successMessage={successMessage}
        onClose={fecharProgresso}
      />
    </>
  );

  if (!showTrigger) {
    return modals;
  }

  return (
    <>
      <Card elevated style={styles.cardGap}>
        <View style={styles.wrap}>
          <View
            style={[styles.dangerBox, { backgroundColor: theme.lossMuted, borderColor: theme.loss }]}
          >
            <ShieldAlert size={20} color={theme.loss} strokeWidth={2.2} />
            <Text style={[ts.caption, styles.dangerHint, { color: theme.textSecondary }]}>
              Remove permanentemente sua conta de login, o banco {codeLabel} e todos os dados deste
              aparelho e da nuvem. Não há como desfazer.
            </Text>
          </View>

          <Button
            title="Excluir conta e banco"
            variant="danger"
            onPress={abrirConfirm}
            loading={loading}
            disabled={loading || deleting}
          />

          {erro && !deleting ? (
            <Text style={[ts.caption, styles.feedback, { color: theme.error }]}>{erro}</Text>
          ) : null}
        </View>
      </Card>
      {modals}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  cardGap: { marginTop: 16 },
  dangerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: PREMIUM.radiusMd,
    borderWidth: 1,
  },
  dangerHint: { flex: 1, lineHeight: 18 },
  feedback: { textAlign: 'center', lineHeight: 18 },
  modalBody: { gap: 14 },
  message: { fontSize: 15, lineHeight: 22 },
  strong: { fontWeight: '800' },
  listBox: {
    borderWidth: 1,
    borderRadius: PREMIUM.radiusMd,
    padding: 12,
    gap: 6,
  },
  listItem: { fontSize: 13, lineHeight: 18 },
  footerRow: { flexDirection: 'row', gap: 10 },
  footerBtn: { flex: 1 },
});
