/* eslint-disable react-hooks/set-state-in-effect -- forms reset when opened and data loads on input change, as in the existing screens. */
import { useEffect, useState } from 'react';
import * as Linking from 'expo-linking';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppScreen, BottomSheet, Button, Card, Input, InfoGrid, Notice, SegmentedControl, StatusBadge } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { pageItems, useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { formatDateTime } from '@/src/utils/format';
import { contactAdminApi, type ContactRequest, type ContactStatus } from '../api/systemApi';

export function ContactRequestsScreen() { return <RoleGate roles={['SYSTEM_ADMIN']}><ContactRequests /></RoleGate>; }

const statusLabel: Record<ContactStatus, string> = { NEW: 'Mới', IN_PROGRESS: 'Đang xử lý', REPLIED: 'Đã phản hồi', CLOSED: 'Đã đóng' };
const statusTone: Record<ContactStatus, 'warning' | 'neutral' | 'success'> = { NEW: 'warning', IN_PROGRESS: 'neutral', REPLIED: 'success', CLOSED: 'neutral' };
type Filter = 'ALL' | ContactStatus;

function ContactRequests() {
  const colors = useThemeColors();
  const [filter, setFilter] = useState<Filter>('NEW');
  const { data, error, loading, refreshing, reload, refresh } = useResource(async () => pageItems<ContactRequest>(await contactAdminApi.list(filter === 'ALL' ? null : filter)), [filter]);
  const [selected, setSelected] = useState<ContactRequest | null>(null);

  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow="Hỗ trợ" title="Yêu cầu liên hệ" subtitle="Yêu cầu gửi từ trang liên hệ công khai." />
    <SegmentedControl value={filter} onChange={setFilter} options={[{ value: 'NEW', label: 'Mới' }, { value: 'IN_PROGRESS', label: 'Đang xử lý' }, { value: 'REPLIED', label: 'Đã trả lời' }, { value: 'ALL', label: 'Tất cả' }]} />
    <View style={styles.list}>
      {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState title={error} onRetry={() => void reload()} />
        : data?.length ? data.map(item => <Pressable key={item.id} accessibilityRole="button" onPress={() => setSelected(item)} style={({ pressed }) => pressed && { opacity: 0.85 }}>
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>{item.subject}</Text>
              <StatusBadge label={statusLabel[item.status]} tone={statusTone[item.status]} />
            </View>
            <Text numberOfLines={2} style={[styles.body, { color: colors.textSecondary }]}>{item.message}</Text>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>{item.name} · {item.email} · {formatDateTime(item.createdAt)}</Text>
          </Card>
        </Pressable>) : <EmptyState icon="mail-open-outline" title="Không có yêu cầu nào" description={filter === 'NEW' ? 'Tất cả yêu cầu mới đã được xử lý.' : undefined} />}
    </View>
    <ContactSheet item={selected} onClose={() => setSelected(null)} onChanged={async updated => { setSelected(updated); await refresh(); }} />
  </AppScreen>;
}

function ContactSheet({ item, onClose, onChanged }: { item: ContactRequest | null; onClose: () => void; onChanged: (item: ContactRequest) => Promise<void> }) {
  const colors = useThemeColors();
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  useEffect(() => { setReply(''); setMessage(null); }, [item?.id]);
  if (!item) return null;

  async function run(key: string, action: () => Promise<ContactRequest>, success: string) {
    setBusy(key); setMessage(null);
    try { const updated = await action(); await onChanged(updated); setMessage({ tone: 'success', text: success }); if (key === 'reply') setReply(''); }
    catch (cause) { setMessage({ tone: 'danger', text: normalizeError(cause).message }); }
    finally { setBusy(null); }
  }

  return <BottomSheet visible title={item.subject} description={`${item.name} · ${formatDateTime(item.createdAt)}`} onClose={onClose}>
    <InfoGrid items={[{ label: 'Email', value: item.email, wide: true }, { label: 'Trạng thái', value: statusLabel[item.status] }, { label: 'Khoa', value: item.facultyId }]} />
    <View style={[styles.quote, { backgroundColor: colors.muted }]}><Text style={[styles.body, { color: colors.text }]}>{item.message}</Text></View>
    {item.replyMessage && <View style={[styles.quote, { backgroundColor: colors.successSoft }]}><Text style={[styles.meta, { color: colors.success }]}>Đã phản hồi {formatDateTime(item.repliedAt)}</Text><Text style={[styles.body, { color: colors.text }]}>{item.replyMessage}</Text></View>}
    <Input label="Phản hồi qua email" placeholder="Nội dung gửi tới người liên hệ" value={reply} onChangeText={setReply} multiline style={styles.multiline} maxLength={5000} />
    <Button title="Gửi phản hồi" loading={busy === 'reply'} disabled={!reply.trim()} onPress={() => void run('reply', () => contactAdminApi.reply(item.id, reply.trim()), 'Đã gửi email phản hồi.')} />
    <View style={styles.row}>
      {item.status !== 'IN_PROGRESS' && item.status !== 'CLOSED' && <Button style={styles.flex} variant="secondary" title="Đang xử lý" loading={busy === 'progress'} onPress={() => void run('progress', () => contactAdminApi.setStatus(item.id, 'IN_PROGRESS'), 'Đã chuyển sang đang xử lý.')} />}
      {item.status !== 'CLOSED' ? <Button style={styles.flex} variant="secondary" title="Đóng yêu cầu" loading={busy === 'close'} onPress={() => void run('close', () => contactAdminApi.setStatus(item.id, 'CLOSED'), 'Đã đóng yêu cầu.')} />
        : <Button style={styles.flex} variant="secondary" title="Mở lại" loading={busy === 'reopen'} onPress={() => void run('reopen', () => contactAdminApi.setStatus(item.id, 'IN_PROGRESS'), 'Đã mở lại yêu cầu.')} />}
    </View>
    <Button variant="secondary" title="Mở ứng dụng email" onPress={() => void Linking.openURL(`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`)} />
    {message && <Notice tone={message.tone}>{message.text}</Notice>}
  </BottomSheet>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  list: { gap: spacing.md, marginTop: spacing.lg },
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: typography.body, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 21 },
  meta: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  quote: { gap: spacing.xs, borderRadius: radius.md, padding: spacing.md },
  multiline: { minHeight: 100, paddingTop: spacing.md, textAlignVertical: 'top' },
});
