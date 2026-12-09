import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppScreen, Button, Card, ConfirmModal, Notice, SegmentedControl, StatusBadge } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { pageItems, useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { formatDateTime } from '@/src/utils/format';
import { labelFor } from '@/src/utils/labels';
import { aiAdminApi, totalPages, type AdminJob } from '../api/systemApi';

export function AdminAiJobsScreen() { return <RoleGate roles={['SYSTEM_ADMIN']}><AdminAiJobs /></RoleGate>; }

type Filter = 'ALL' | 'ACTIVE' | 'FAILED';
const active = (job: AdminJob) => job.status === 'PENDING' || job.status === 'PROCESSING';
const typeLabel: Record<string, string> = { QUESTION_GENERATION: 'Tạo câu hỏi', ANALYSIS: 'Phân tích', CHAT: 'Trò chuyện' };

function duration(seconds?: number | null) {
  if (!seconds && seconds !== 0) return null;
  if (seconds < 60) return `${seconds} giây`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} phút` : `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
}

function AdminAiJobs() {
  const colors = useThemeColors();
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState<Filter>('ALL');
  const { data, error, loading, refreshing, reload, refresh } = useResource(async () => { const result = await aiAdminApi.jobs(page); return { items: pageItems<AdminJob>(result), pages: totalPages(result) }; }, [page]);
  const [pending, setPending] = useState<{ job: AdminJob; action: 'cancel' | 'retry' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const items = (data?.items ?? []).filter(job => filter === 'ALL' || (filter === 'ACTIVE' ? active(job) : job.status === 'FAILED'));

  async function confirm() {
    if (!pending) return;
    setBusy(true); setMessage(null);
    try {
      if (pending.action === 'cancel') await aiAdminApi.cancel(pending.job.jobId); else await aiAdminApi.retry(pending.job.jobId);
      setMessage({ tone: 'success', text: pending.action === 'cancel' ? 'Đã hủy tác vụ.' : 'Đã đưa tác vụ vào hàng đợi chạy lại.' });
      await refresh();
    } catch (cause) { setMessage({ tone: 'danger', text: normalizeError(cause).message }); }
    finally { setBusy(false); setPending(null); }
  }

  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow="Hệ thống" title="Tác vụ AI" subtitle="Theo dõi, hủy hoặc chạy lại tác vụ AI của toàn hệ thống." />
    <SegmentedControl value={filter} onChange={setFilter} options={[{ value: 'ALL', label: 'Tất cả' }, { value: 'ACTIVE', label: 'Đang chạy' }, { value: 'FAILED', label: 'Thất bại' }]} />
    {message && <View style={styles.gap}><Notice tone={message.tone}>{message.text}</Notice></View>}
    <View style={styles.list}>
      {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState title={error} onRetry={() => void reload()} />
        : items.length ? items.map(job => <Card key={job.jobId} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={[styles.title, { color: colors.text }]}>{typeLabel[job.type] ?? job.type}{job.jobCode ? ` · ${job.jobCode}` : ''}</Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>{job.creator?.fullName || job.creator?.lecturerCode || 'Không rõ người tạo'}{job.context?.subjectName ? ` · ${job.context.subjectName}` : ''}</Text>
            </View>
            <StatusBadge label={labelFor(job.status)} tone={job.status === 'COMPLETED' ? 'success' : job.status === 'FAILED' ? 'danger' : active(job) ? 'warning' : 'neutral'} />
          </View>
          {active(job) && <View style={[styles.track, { backgroundColor: colors.muted }]}><View style={[styles.fill, { width: `${Math.max(4, Math.min(100, job.progress || 0))}%`, backgroundColor: colors.accent }]} /></View>}
          <Text style={[styles.meta, { color: colors.textSecondary }]}>{formatDateTime(job.createdAt)}{duration(job.durationSeconds) ? ` · ${duration(job.durationSeconds)}` : ''}{typeof job.generatedCount === 'number' ? ` · ${job.generatedCount} câu` : ''}</Text>
          {job.possiblyStuck && <Notice tone="warning">Tác vụ chạy lâu bất thường, có thể đã bị treo.</Notice>}
          {(active(job) || job.status === 'FAILED') && <View style={styles.row}>
            {active(job) && <Button style={styles.flex} variant="secondary" title="Hủy tác vụ" onPress={() => setPending({ job, action: 'cancel' })} />}
            {(job.status === 'FAILED' || job.possiblyStuck) && <Button style={styles.flex} title="Chạy lại" onPress={() => setPending({ job, action: 'retry' })} />}
          </View>}
        </Card>) : <EmptyState icon="sparkles-outline" title="Không có tác vụ phù hợp" />}
    </View>
    {data && data.pages > 1 && <View style={[styles.row, styles.gap]}>
      <Button style={styles.flex} variant="secondary" title="Trang trước" disabled={page === 0} onPress={() => setPage(value => value - 1)} />
      <Text style={[styles.pageText, { color: colors.textSecondary }]}>{page + 1}/{data.pages}</Text>
      <Button style={styles.flex} variant="secondary" title="Trang sau" disabled={page + 1 >= data.pages} onPress={() => setPage(value => value + 1)} />
    </View>}
    <ConfirmModal visible={pending !== null} destructive={pending?.action === 'cancel'} title={pending?.action === 'cancel' ? 'Hủy tác vụ AI?' : 'Chạy lại tác vụ?'} description={pending?.action === 'cancel' ? 'Tác vụ sẽ dừng và không tạo thêm câu hỏi.' : 'Hệ thống tạo lại tác vụ với cùng cấu hình.'} confirmTitle={pending?.action === 'cancel' ? 'Hủy tác vụ' : 'Chạy lại'} loading={busy} onCancel={() => setPending(null)} onConfirm={() => void confirm()} />
  </AppScreen>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  gap: { marginTop: spacing.md },
  list: { gap: spacing.md, marginTop: spacing.lg },
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21 },
  meta: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  track: { height: 6, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  pageText: { fontFamily: fonts.semibold, fontSize: typography.label },
});
