import { PasswordMeter, passwordLevel } from '@/src/features/auth/PasswordMeter';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { AppHeader, ErrorState } from '@/src/components/shared';
import { AppScreen, Button, Card, Input } from '@/src/components/ui';
import { authApi } from '@/src/features/auth/api/authApi';
import { normalizeError } from '@/src/services/api/errors';
import { authStore } from '@/src/stores/authStore';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { fonts, spacing, typography } from '@/src/theme/tokens';

export function ChangePasswordScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  async function submit() {
    setError(''); setSuccess('');
    if (!currentPassword || !newPassword || !confirmPassword) { setError('Vui lòng điền đầy đủ các trường.'); return; }
    if (passwordLevel(newPassword) !== 3) { setError('Hãy chọn mật khẩu mạnh.'); return; }
    if (newPassword !== confirmPassword) { setError('Mật khẩu xác nhận chưa khớp.'); return; }
    setBusy(true);
    try { await authApi.changePassword({ currentPassword, newPassword }); setSuccess('Đổi mật khẩu thành công. Đang chuyển về đăng nhập…'); setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setTimeout(() => { void authStore.clear().finally(() => router.replace('/(auth)/login')); }, 900); }
    catch (cause) { setError(normalizeError(cause).message); }
    finally { setBusy(false); }
  }
  return <AppScreen scroll><AppHeader title="Đổi mật khẩu" subtitle="Bảo vệ tài khoản HAU EXAM" showIdentity={false} />
    <Card style={styles.card}><Text style={[styles.intro, { color: colors.textSecondary }]}>Hãy chọn mật khẩu mạnh và khác mật khẩu hiện tại.</Text>
      <Input label="Mật khẩu hiện tại" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry autoComplete="current-password" />
      <Input label="Mật khẩu mới" value={newPassword} onChangeText={setNewPassword} secureTextEntry autoComplete="new-password" /><PasswordMeter value={newPassword}/>
      <Input label="Xác nhận mật khẩu mới" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry autoComplete="new-password" />
      {error ? <ErrorState title={error} /> : null}
      {success ? <Text accessibilityRole="alert" style={[styles.success, { color: colors.success }]}>{success}</Text> : null}
      <Button title="Cập nhật mật khẩu" loading={busy} disabled={busy || !currentPassword || passwordLevel(newPassword)!==3 || newPassword!==confirmPassword} onPress={() => void submit()} />
      <Button title="Quay lại cài đặt" variant="secondary" onPress={() => router.push('/settings' as Href)} />
    </Card>
  </AppScreen>;
}

const styles = StyleSheet.create({ card: { gap: spacing.md }, intro: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 22, marginBottom: spacing.sm }, success: { fontFamily: fonts.semibold, fontSize: typography.label } });
