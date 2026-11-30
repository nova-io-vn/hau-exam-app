import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthLayout } from '@/src/features/auth/components/AuthLayout';
import { AuthError } from '@/src/features/auth/components/AuthError';
import { authApi } from '@/src/features/auth/api/authApi';
import { authErrorMessage } from '@/src/features/auth/model/authMessages';
import { authStore } from '@/src/stores/authStore';
import { Button, Input } from '@/src/components/ui';
import { spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { profileApi } from '@/src/features/profile/api/profileApi';
import { normalizeError } from '@/src/services/api';

export function LoginScreen() {
  const router = useRouter(); const [lecturerCode, setLecturerCode] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const colors = useThemeColors();
  const passwordField = useRef<TextInput>(null);
  const submitting = useRef(false);
  async function submit() {
    if (submitting.current || !lecturerCode.trim() || !password) return;
    submitting.current = true;
    setError('');
    setLoading(true);
    try {
      await authStore.set(await authApi.login({ lecturerCode: lecturerCode.trim(), password }));
      try { authStore.updateProfile(await profileApi.getMe()); } catch { /* Protected screens can retry profile data. */ }
      router.replace('/(tabs)');
    } catch (reason) {
      const { code } = normalizeError(reason);
      if (code === 'ACCOUNT_PENDING_APPROVAL' || code === 'ACCOUNT_PENDING') {
        router.replace('/(auth)/pending-approval');
      } else {
        setError(authErrorMessage(reason, 'Đăng nhập không thành công.'));
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }
  return <AuthLayout title="Đăng nhập" description="Nhập mã giảng viên và mật khẩu."><View style={styles.form}><AuthError message={error} /><Input label="Mã giảng viên" value={lecturerCode} onChangeText={setLecturerCode} autoCapitalize="characters" autoComplete="username" returnKeyType="next" onSubmitEditing={() => passwordField.current?.focus()} /><Input ref={passwordField} label="Mật khẩu" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" returnKeyType="go" onSubmitEditing={() => void submit()} /><Button title="Đăng nhập" loading={loading} disabled={!lecturerCode.trim() || !password || loading} onPress={() => void submit()} /><Pressable accessibilityRole="button" onPress={() => router.push('/(auth)/forgot-password')}><Text style={[styles.link, { color: colors.accent }]}>Quên mật khẩu?</Text></Pressable><Text style={[styles.registerPrompt, { color: colors.textSecondary }]}>Chưa có tài khoản?</Text><Pressable accessibilityRole="button" onPress={() => router.push('/(auth)/register')}><Text style={[styles.link, { color: colors.accent }]}>Đăng ký tài khoản</Text></Pressable></View></AuthLayout>;
}
const styles = StyleSheet.create({ form: { gap: spacing.lg }, link: { minHeight: 44, textAlignVertical: 'center', paddingVertical: 10, fontSize: typography.body, fontWeight: '600', textAlign: 'center' }, registerPrompt: { fontSize: typography.label, textAlign: 'center', marginTop: spacing.md } });
