import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppScreen, Button, Card, ConfirmModal, InfoGrid, Notice, SectionHeader } from '@/src/components/ui';
import { AppHeader, ErrorState, ListSkeleton } from '@/src/components/shared';
import { useAuth } from '@/src/app/providers/AppProviders';
import { useChapterTree, useSubjects } from '@/src/features/catalog/useCatalog';
import { useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { formatDateTime } from '@/src/utils/format';
import { labelFor } from '@/src/utils/labels';
import { questionApi } from '../api/questionApi';
import { QuestionContent } from '../components/QuestionContent';

const actionLabels: Record<string, string> = { SUBMIT: 'Gửi phê duyệt', SUBMITTED: 'Gửi phê duyệt', APPROVE: 'Phê duyệt', APPROVED: 'Phê duyệt', REJECT: 'Từ chối', REJECTED: 'Từ chối', REQUEST_REVISION: 'Yêu cầu chỉnh sửa', REVISION_REQUESTED: 'Yêu cầu chỉnh sửa', NEED_REVISION: 'Yêu cầu chỉnh sửa', ARCHIVE: 'Lưu trữ', ARCHIVED: 'Lưu trữ', RESTORE: 'Khôi phục', RESTORED: 'Khôi phục' };

export function QuestionDetailScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: question, setData, error, loading, refreshing, reload, refresh } = useResource(() => questionApi.get(id), [id]);
  const { subjectName } = useSubjects();
  const tree = useChapterTree(question?.subjectId);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'archive' | 'restore' | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  async function run(key: 'submit' | 'archive' | 'restore', success: string) {
    if (!question) return;
    setBusy(key); setMessage(null);
    try { setData(await questionApi[key](question.id)); setMessage({ tone: 'success', text: success }); }
    catch (cause) { setMessage({ tone: 'danger', text: normalizeError(cause).message }); }
    finally { setBusy(null); setConfirm(null); }
  }

  if (loading && !question) return <AppScreen><AppHeader title="Chi tiết câu hỏi" /><ListSkeleton /></AppScreen>;
  if (error || !question) return <AppScreen><AppHeader title="Chi tiết câu hỏi" /><ErrorState title={error || 'Không tìm thấy câu hỏi'} onRetry={() => void reload()} /></AppScreen>;

  const owner = question.createdBy === session?.userId;
  const editable = owner && (question.status === 'DRAFT' || question.status === 'NEED_REVISION');
  const canArchive = question.status === 'APPROVED' && (owner || session?.role === 'SUBJECT_ADMIN');
  const canRestore = question.status === 'ARCHIVED' && (owner || session?.role === 'SUBJECT_ADMIN');
  const history = [...(question.reviewHistory ?? [])].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const latestComment = history.find(item => item.comment)?.comment;

  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow={labelFor(question.source)} title="Chi tiết câu hỏi" subtitle={subjectName(question.subjectId)} />
    {latestComment && question.status === 'NEED_REVISION' && <View style={styles.gapBottom}><Notice tone="warning" title="Cần chỉnh sửa">{latestComment}</Notice></View>}
    <Card style={styles.card}>
      <QuestionContent question={question} />
    </Card>
    <Card style={[styles.card, styles.gap]}>
      <InfoGrid items={[
        { label: 'Chương', value: tree.loading ? 'Đang tải…' : tree.nameOf(question.chapterId), wide: true },
        { label: 'Chủ đề', value: question.topicId ? tree.nameOf(question.topicId) : 'Không gắn chủ đề', wide: true },
        { label: 'Loại câu hỏi', value: labelFor(question.type) },
        { label: 'Độ khó', value: labelFor(question.difficulty) },
        { label: 'Tạo lúc', value: formatDateTime(question.createdAt) },
        { label: 'Cập nhật', value: formatDateTime(question.updatedAt) },
      ]} />
    </Card>
    {message && <View style={styles.gap}><Notice tone={message.tone}>{message.text}</Notice></View>}
    <View style={styles.actions}>
      {editable && <>
        <Button title="Chỉnh sửa câu hỏi" variant="secondary" icon={<Ionicons name="create-outline" size={18} color={colors.text} />} onPress={() => router.push({ pathname: '/question/edit/[id]', params: { id: question.id } })} />
        <Button title={question.status === 'NEED_REVISION' ? 'Gửi lại phê duyệt' : 'Gửi phê duyệt'} loading={busy === 'submit'} onPress={() => void run('submit', 'Đã gửi câu hỏi tới quản trị viên chuyên môn.')} />
      </>}
      {canArchive && <Button title="Lưu trữ câu hỏi" variant="secondary" icon={<Ionicons name="archive-outline" size={18} color={colors.text} />} onPress={() => setConfirm('archive')} />}
      {canRestore && <Button title="Khôi phục câu hỏi" icon={<Ionicons name="refresh-outline" size={18} color={colors.onAccent} />} onPress={() => setConfirm('restore')} />}
    </View>

    {history.length > 0 && <>
      <SectionHeader title="Lịch sử xét duyệt" />
      <Card style={styles.card}>{history.map((item, index) => <View key={item.id} style={styles.event}>
        <View style={styles.rail}><View style={[styles.dot, { backgroundColor: index === 0 ? colors.accent : colors.border }]} />{index < history.length - 1 && <View style={[styles.line, { backgroundColor: colors.borderLight }]} />}</View>
        <View style={styles.eventBody}>
          <Text style={[styles.eventTitle, { color: colors.text }]}>{actionLabels[item.action] ?? labelFor(item.action)}</Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>{formatDateTime(item.timestamp)}</Text>
          {item.comment && <View style={[styles.comment, { backgroundColor: colors.muted }]}><Text style={[styles.body, { color: colors.text }]}>{item.comment}</Text></View>}
        </View>
      </View>)}</Card>
    </>}
    <ConfirmModal visible={confirm !== null} title={confirm === 'archive' ? 'Lưu trữ câu hỏi?' : 'Khôi phục câu hỏi?'} description={confirm === 'archive' ? 'Câu hỏi lưu trữ không còn được chọn khi sinh đề thi.' : 'Câu hỏi sẽ trở lại trạng thái đã duyệt và có thể được chọn vào đề.'} confirmTitle={confirm === 'archive' ? 'Lưu trữ' : 'Khôi phục'} loading={busy !== null} onCancel={() => setConfirm(null)} onConfirm={() => confirm && void run(confirm, confirm === 'archive' ? 'Đã lưu trữ câu hỏi.' : 'Đã khôi phục câu hỏi.')} />
  </AppScreen>;
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  gap: { marginTop: spacing.md },
  gapBottom: { marginBottom: spacing.md },
  actions: { gap: spacing.md, marginTop: spacing.lg },
  event: { flexDirection: 'row', gap: spacing.md },
  rail: { alignItems: 'center', width: 12 },
  dot: { width: 10, height: 10, borderRadius: radius.pill, marginTop: 5 },
  line: { flex: 1, width: 2, marginTop: 2 },
  eventBody: { flex: 1, gap: 2, paddingBottom: spacing.md },
  eventTitle: { fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 20 },
  meta: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  comment: { borderRadius: radius.sm, padding: spacing.sm, marginTop: spacing.xs },
  body: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 20 },
});
