/* eslint-disable react-hooks/set-state-in-effect -- forms reset when opened and data loads on input change, as in the existing screens. */
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { StyleSheet, Text, View } from 'react-native';
import { AppScreen, Button, Card, Input, ListGroup, Notice, SectionHeader, SwitchRow } from '@/src/components/ui';
import { AppHeader, ErrorState, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useAuth } from '@/src/app/providers/AppProviders';
import { useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { formatDateTime } from '@/src/utils/format';
import { telegramApi, type ChannelPreferences, type TelegramPreferences } from '../api/telegramApi';

const labels: Record<keyof TelegramPreferences, string> = { newUsers: 'Người dùng mới đăng ký', actionable: 'Tài khoản cần xử lý', systemEvents: 'Cảnh báo hệ thống', loginEvents: 'Đăng nhập thành công', questionPending: 'Câu hỏi mới chờ phê duyệt', questionResubmitted: 'Câu hỏi gửi duyệt lại', subjectEvents: 'Thông báo chuyên môn', assignments: 'Công việc biên soạn được giao', reviewResults: 'Kết quả duyệt câu hỏi', aiResults: 'Kết quả tác vụ AI' };
const adminKeys: (keyof TelegramPreferences)[] = ['newUsers', 'actionable', 'systemEvents', 'loginEvents'];
const subjectKeys: (keyof TelegramPreferences)[] = ['questionPending', 'questionResubmitted', 'subjectEvents'];
const userKeys: (keyof TelegramPreferences)[] = ['assignments', 'reviewResults', 'aiResults'];

export function TelegramScreen() { return <RoleGate roles={['SYSTEM_ADMIN', 'SUBJECT_ADMIN', 'USER']}><Telegram /></RoleGate>; }

function Telegram() {
  const colors = useThemeColors();
  const role = useAuth().session?.role;
  const isAdmin = role === 'SYSTEM_ADMIN';
  const { data, setData, error, loading, refreshing, reload, refresh } = useResource(async () => {
    const [status, preferences, channels, admin] = await Promise.all([telegramApi.status(), telegramApi.preferences(), telegramApi.channels(), isAdmin ? telegramApi.admin().catch(() => null) : Promise.resolve(null)]);
    return { status, preferences, channels, admin };
  }, [isAdmin]);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger' | 'info'; text: string } | null>(null);
  const [botUsername, setBotUsername] = useState('');
  const [botToken, setBotToken] = useState('');
  const [botEnabled, setBotEnabled] = useState(true);
  useEffect(() => { if (data?.admin) setBotUsername(data.admin.botUsername ?? ''); }, [data?.admin]);

  async function run(key: string, action: () => Promise<unknown>, success: string) {
    setBusy(key); setMessage(null);
    try { await action(); setMessage({ tone: 'success', text: success }); }
    catch (cause) { setMessage({ tone: 'danger', text: normalizeError(cause).message }); }
    finally { setBusy(null); }
  }

  async function toggleChannel(key: keyof ChannelPreferences, value: boolean) {
    if (!data) return;
    const previous = data.channels;
    const next = { ...previous, [key]: value };
    setData(current => current && { ...current, channels: next });
    setBusy('channel-' + key); setMessage(null);
    try { const saved = await telegramApi.saveChannels(next); setData(current => current && { ...current, channels: saved }); }
    catch (cause) { setData(current => current && { ...current, channels: previous }); setMessage({ tone: 'danger', text: normalizeError(cause).message }); }
    finally { setBusy(null); }
  }

  async function connect() {
    setBusy('link'); setMessage(null);
    try {
      const link = await telegramApi.link();
      await Linking.openURL(link.url);
      setMessage({ tone: 'info', text: `Bấm "Start" trong Telegram để hoàn tất. Liên kết hết hạn lúc ${formatDateTime(link.expiresAt)}. Kéo xuống để cập nhật trạng thái.` });
    } catch (cause) { setMessage({ tone: 'danger', text: normalizeError(cause).message }); }
    finally { setBusy(null); }
  }

  if (loading && !data) return <AppScreen><AppHeader title="Cài đặt thông báo" /><ListSkeleton /></AppScreen>;
  if (error || !data) return <AppScreen><AppHeader title="Cài đặt thông báo" /><ErrorState title={error || 'Không tải được cấu hình'} onRetry={() => void reload()} /></AppScreen>;

  const keys = isAdmin ? adminKeys : role === 'SUBJECT_ADMIN' ? subjectKeys : userKeys;
  const telegramOff = !data.channels.telegram;
  const connected = data.status.connected;
  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow="Thông báo" title="Cài đặt thông báo" subtitle="Chọn kênh nhận thông báo ngoài ứng dụng." />
    <SectionHeader title="Nhận thông báo qua" />
    <ListGroup>
      <SwitchRow first title="Email" description="Thư tổng hợp thông báo chưa đọc mỗi ngày" value={data.channels.email} disabled={busy === 'channel-email'} onChange={value => void toggleChannel('email', value)} />
      <SwitchRow title="Telegram" description={connected ? 'Gửi ngay tới Telegram đã kết nối' : 'Cần kết nối Telegram bên dưới'} value={data.channels.telegram} disabled={busy === 'channel-telegram'} onChange={value => void toggleChannel('telegram', value)} />
    </ListGroup>
    <Text style={[styles.meta, styles.note, { color: colors.textSecondary }]}>Thông báo trong ứng dụng luôn được giữ. Mã OTP và email duyệt tài khoản vẫn luôn được gửi.</Text>

    <SectionHeader title="Telegram" />
    <Card style={styles.card}>
      <View style={styles.status}>
        <View style={[styles.icon, { backgroundColor: connected ? colors.successSoft : colors.muted }]}><Ionicons name="paper-plane-outline" size={22} color={connected ? colors.success : colors.textSecondary} accessible={false} /></View>
        <View style={styles.flex}>
          <Text style={[styles.title, { color: colors.text }]}>{connected ? 'Đã kết nối' : 'Chưa kết nối'}</Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>{connected ? `${data.status.username ? `@${data.status.username} · ` : ''}từ ${formatDateTime(data.status.linkedAt)}` : 'Kết nối tài khoản Telegram để nhận thông báo.'}</Text>
        </View>
      </View>
      {connected ? <View style={styles.row}>
        <Button style={styles.flex} variant="secondary" title="Gửi thử" loading={busy === 'test'} onPress={() => void run('test', telegramApi.test, 'Đã gửi tin nhắn thử.')} />
        <Button style={styles.flex} variant="destructive" title="Ngắt kết nối" loading={busy === 'unlink'} onPress={() => void run('unlink', async () => { await telegramApi.unlink(); await refresh(); }, 'Đã ngắt kết nối Telegram.')} />
      </View> : <Button title="Kết nối Telegram" loading={busy === 'link'} onPress={() => void connect()} />}
    </Card>
    {message && <View style={styles.gap}><Notice tone={message.tone}>{message.text}</Notice></View>}

    <SectionHeader title="Loại thông báo Telegram" />
    {telegramOff && <Notice tone="info">Kênh Telegram đang tắt nên các lựa chọn dưới đây tạm không áp dụng.</Notice>}
    <ListGroup>{keys.map((key, index) => <SwitchRow key={key} first={index === 0} disabled={telegramOff} title={labels[key]} value={data.preferences[key] !== false} onChange={value => setData(current => current && { ...current, preferences: { ...current.preferences, [key]: value } })} />)}</ListGroup>
    <Button style={styles.gap} variant="secondary" title="Lưu tùy chọn" loading={busy === 'prefs'} onPress={() => void run('prefs', () => telegramApi.savePreferences(data.preferences), 'Đã lưu tùy chọn thông báo.')} />

    {isAdmin && <>
      <SectionHeader title="Cấu hình bot" />
      <Card style={styles.card}>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>{data.admin?.configured ? `Đang dùng @${data.admin.botUsername}${data.admin.webhookStatus ? ` · webhook ${data.admin.webhookStatus}` : ''}` : 'Bot chưa được cấu hình.'}</Text>
        <Input label="Tên bot" placeholder="vd: hau_exam_bot" autoCapitalize="none" value={botUsername} onChangeText={setBotUsername} />
        <Input label="Bot token" placeholder={data.admin?.configured ? 'Để trống để giữ token hiện tại' : 'Token từ BotFather'} secureTextEntry autoCapitalize="none" value={botToken} onChangeText={setBotToken} />
        <ListGroup><SwitchRow first title="Bật thông báo Telegram" value={botEnabled} onChange={setBotEnabled} /></ListGroup>
        <View style={styles.row}>
          <Button style={styles.flex} variant="secondary" title="Kiểm tra bot" loading={busy === 'verify'} onPress={() => void run('verify', telegramApi.testAdmin, 'Bot phản hồi bình thường.')} />
          <Button style={styles.flex} title="Lưu cấu hình" loading={busy === 'bot'} disabled={!botUsername.trim()} onPress={() => void run('bot', async () => { await telegramApi.saveAdmin({ botUsername: botUsername.trim().replace(/^@/, ''), botToken: botToken.trim() || undefined, enabled: botEnabled }); setBotToken(''); await refresh(); }, 'Đã lưu cấu hình bot.')} />
        </View>
      </Card>
    </>}
  </AppScreen>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  card: { gap: spacing.md },
  gap: { marginTop: spacing.md },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 46, height: 46, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: typography.body, lineHeight: 22 },
  meta: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18 },
  row: { flexDirection: 'row', gap: spacing.md },
  note: { marginTop: spacing.sm },
});
