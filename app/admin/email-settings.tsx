import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { AppHeader, ErrorState, LoadingIndicator } from '@/src/components/shared';
import { AppScreen, Button, Card, Input } from '@/src/components/ui';
import { api } from '@/src/services/api';
import { spacing } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';

const endpoint = '/api/v1/admin/email-settings';
const protocols = ['NONE', 'STARTTLS', 'SSL_TLS'] as const;
type Security = typeof protocols[number];
type Settings = { smtpHost: string; smtpPort: number; smtpUsername: string; passwordConfigured: boolean; fromEmail: string; fromName: string; security: Security; enabled: boolean };
type Form = Omit<Settings, 'smtpPort'> & { smtpPort: string; smtpPassword: string };
const asForm = ({ smtpPort, ...settings }: Settings): Form => ({ ...settings, smtpPort: String(smtpPort), smtpPassword: '' });

function EmailSettingsForm() {
  const router = useRouter();
  const colors = useThemeColors();
  const [form, setForm] = useState<Form>();
  const [recipient, setRecipient] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<'load' | 'save' | 'send' | null>('load');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loadVersion, setLoadVersion] = useState(0);
  useEffect(() => {
    let active = true;
    void api.get<Settings>(endpoint)
      .then(settings => { if (active) setForm(asForm(settings)); })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Không thể tải cấu hình email.'); })
      .finally(() => { if (active) setBusy(null); });
    return () => { active = false; };
  }, [loadVersion]);

  function reload() {
    setBusy('load');
    setError('');
    setLoadVersion(current => current + 1);
  }

  function update<K extends keyof Form>(key: K, value: Form[K]) {
    setForm(current => current && { ...current, [key]: value });
    setDirty(true);
    setFeedback('');
  }

  async function save() {
    if (!form || busy) return;
    setBusy('save'); setError(''); setFeedback('');
    const { passwordConfigured: _configured, smtpPassword, smtpPort, ...settings } = form;
    try {
      const updated = await api.put<Settings>(endpoint, { ...settings, smtpPort: Number(smtpPort), smtpPassword: smtpPassword || undefined });
      setForm(asForm(updated)); setDirty(false); setFeedback('Đã lưu cấu hình email.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không thể lưu cấu hình email.'); }
    finally { setBusy(null); }
  }

  async function send() {
    if (busy || dirty || !recipient.trim()) return;
    setBusy('send'); setError(''); setFeedback('');
    try { await api.post(`${endpoint}/test`, { recipient: recipient.trim() }); setFeedback('Máy chủ SMTP đã tiếp nhận email kiểm tra.'); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không thể gửi email kiểm tra.'); }
    finally { setBusy(null); }
  }

  const port = Number(form?.smtpPort);
  const canSave = dirty && Number.isInteger(port) && port >= 1 && port <= 65535;

  return <AppScreen scroll>
    <AppHeader title="Cấu hình email" />
    <View style={styles.stack}>
      {busy === 'load' && <LoadingIndicator label="Đang tải cấu hình email" />}
      {error && <ErrorState title={error} />}
      {!form && !busy && <Button title="Thử lại" onPress={reload} />}
      {form && <>
        <Card style={styles.stack}>
          <Input label="Máy chủ SMTP" value={form.smtpHost} autoCapitalize="none" onChangeText={value => update('smtpHost', value)} />
          <Input label="Cổng" value={form.smtpPort} keyboardType="number-pad" onChangeText={value => update('smtpPort', value)} />
          <Text style={{ color: colors.text }}>Bảo mật</Text>
          <View style={styles.actions}>{protocols.map(protocol => (
            <Pressable key={protocol} accessibilityRole="radio" accessibilityState={{ checked: form.security === protocol }}
              onPress={() => update('security', protocol)}
              style={[styles.option, { borderColor: colors.border, backgroundColor: form.security === protocol ? colors.accentSoft : colors.surface }]}>
              <Text style={{ color: colors.text }}>{protocol === 'NONE' ? 'Không' : protocol.replace('_', '/')}</Text>
            </Pressable>
          ))}</View>
          <Input label="Tài khoản SMTP" value={form.smtpUsername} autoCapitalize="none" onChangeText={value => update('smtpUsername', value)} />
          <Input label="Mật khẩu ứng dụng" secureTextEntry value={form.smtpPassword}
            placeholder={form.passwordConfigured ? 'Đã cấu hình · để trống nếu giữ nguyên' : 'Nhập mật khẩu SMTP'}
            onChangeText={value => update('smtpPassword', value)} />
          <Input label="Email người gửi" value={form.fromEmail} autoCapitalize="none" keyboardType="email-address" onChangeText={value => update('fromEmail', value)} />
          <Input label="Tên người gửi" value={form.fromName} onChangeText={value => update('fromName', value)} />
          <View style={styles.toggle}><Text style={{ color: colors.text }}>Bật gửi email</Text>
            <Switch accessibilityLabel="Bật gửi email" value={form.enabled} onValueChange={value => update('enabled', value)} />
          </View>
          <Button title="Lưu cấu hình" loading={busy === 'save'} disabled={!canSave || Boolean(busy)} onPress={() => void save()} />
        </Card>
        <Card style={styles.stack}>
          <Input label="Email nhận kiểm tra" value={recipient} autoCapitalize="none" keyboardType="email-address" onChangeText={setRecipient} />
          <Button title="Gửi email kiểm tra" variant="secondary" loading={busy === 'send'}
            disabled={dirty || Boolean(busy) || !form.enabled || !recipient.trim()} onPress={() => void send()} />
          {dirty && <Text style={{ color: colors.textSecondary }}>Lưu cấu hình trước khi gửi email kiểm tra.</Text>}
        </Card>
      </>}
      {feedback && <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>{feedback}</Text>}
      <Button title="Quay lại" variant="secondary" onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/more')} />
    </View>
  </AppScreen>;
}

export default function EmailSettings() {
  return <RoleGate roles={['SYSTEM_ADMIN']}><EmailSettingsForm /></RoleGate>;
}

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: { minHeight: 44, paddingHorizontal: spacing.md, borderWidth: 1, borderRadius: 8, justifyContent: 'center' },
  toggle: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
});
