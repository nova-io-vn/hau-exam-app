import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppScreen, Button, Card, ConfirmModal, InfoGrid, ListGroup, ListItem, Notice, SectionHeader } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useSubjects } from '@/src/features/catalog/useCatalog';
import { useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { formatDateTime, formatPercent } from '@/src/utils/format';
import { examApi, versionCode } from '../api/examApi';
import { ExportSheet } from '../components/ExportSheet';

export function ExamDetailScreen() { return <RoleGate roles={['SUBJECT_ADMIN']}><ExamDetailContent /></RoleGate>; }

function ExamDetailContent() {
  const colors = useThemeColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { subjectName } = useSubjects();
  const { data: exam, setData, error, loading, refreshing, reload, refresh } = useResource(() => examApi.getExam(id), [id]);
  const matrix = useResource(() => (exam?.matrixId ? examApi.getMatrix(exam.matrixId) : Promise.resolve(null)), [exam?.matrixId]);
  const [exportVersion, setExportVersion] = useState<number | 'all' | null>(null);
  const [confirmVersion, setConfirmVersion] = useState(false);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  async function addVersion() {
    setCreating(true); setMessage(null);
    try {
      const updated = await examApi.newVersion(id);
      setData(updated);
      const newest = Math.max(...updated.versions.map(versionCode));
      setMessage({ tone: 'success', text: `Đã tạo thêm mã đề ${newest}.` });
    } catch (cause) { setMessage({ tone: 'danger', text: normalizeError(cause).message }); }
    finally { setCreating(false); setConfirmVersion(false); }
  }

  if (loading && !exam) return <AppScreen><AppHeader title="Chi tiết đề thi" /><ListSkeleton /></AppScreen>;
  if (error || !exam) return <AppScreen><AppHeader title="Chi tiết đề thi" />{error ? <ErrorState title={error} onRetry={() => void reload()} /> : <EmptyState title="Không tìm thấy đề thi" />}</AppScreen>;

  const versions = [...exam.versions].sort((a, b) => versionCode(a) - versionCode(b));
  const codes = versions.map(versionCode);
  const range = codes.length ? (codes.length > 1 ? `${codes[0]}–${codes[codes.length - 1]}` : String(codes[0])) : '—';
  const perVersion = versions[0]?.questionCount ?? versions[0]?.questions.length;

  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow={exam.examCode || 'Đề thi'} title={exam.name} subtitle={subjectName(exam.subjectId)} />
    <Card style={styles.card}>
      <InfoGrid items={[
        { label: 'Thời gian làm bài', value: exam.durationMinutes ? `${exam.durationMinutes} phút` : null },
        { label: 'Mã đề', value: `${range} (${codes.length})` },
        { label: 'Số câu mỗi mã', value: perVersion },
        { label: 'Trộn câu / đáp án', value: `${exam.shuffleQuestions ? 'Có' : 'Không'} / ${exam.shuffleAnswers ? 'Có' : 'Không'}` },
        { label: 'Ma trận', value: matrix.data?.name ?? (matrix.loading ? 'Đang tải…' : null), wide: true },
        { label: 'Tạo lúc', value: formatDateTime(exam.createdAt), wide: true },
      ]} />
      <View style={styles.actions}>
        <Button style={styles.flex} title="Xuất PDF" icon={<Ionicons name="download-outline" size={18} color={colors.onAccent} />} onPress={() => setExportVersion(codes[0] ?? 'all')} />
        <Button style={styles.flex} title="Thêm mã đề" variant="secondary" icon={<Ionicons name="add" size={18} color={colors.text} />} loading={creating} onPress={() => setConfirmVersion(true)} />
      </View>
    </Card>
    {message && <View style={styles.notice}><Notice tone={message.tone}>{message.text}</Notice></View>}
    {exam.reuse?.warning && <View style={styles.notice}><Notice tone="warning" title="Câu hỏi bị lặp giữa các mã đề">{exam.reuse.warningMessage || `Tỉ lệ dùng lại ${formatPercent(exam.reuse.reuseRate, 1)}.`}</Notice></View>}

    <SectionHeader title="Các mã đề" count={versions.length} />
    {versions.length ? <ListGroup>{versions.map((version, index) => {
      const code = versionCode(version);
      return <ListItem key={version.id} first={index === 0} icon="document-outline" title={`Mã đề ${code}`}
        subtitle={`${version.questionCount ?? version.questions.length} câu · trùng tối đa ${formatPercent(version.maxOverlapRate ?? 0, 1)}`}
        meta={formatDateTime(version.createdAt)}
        onPress={() => router.push({ pathname: '/exams/[id]/version/[version]', params: { id: exam.id, version: String(code) } })}
        right={<View style={styles.rowActions}>
          <Button title="PDF" variant="secondary" style={styles.small} onPress={() => setExportVersion(code)} />
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} accessible={false} />
        </View>} />;
    })}</ListGroup> : <EmptyState title="Chưa có mã đề" />}
    {exam.reuse && <Text style={[styles.foot, { color: colors.textSecondary }]}>{exam.reuse.uniqueQuestionCount} câu hỏi khác nhau trên {exam.reuse.totalQuestionSelections} lượt chọn · dùng lại {formatPercent(exam.reuse.reuseRate, 1)}</Text>}

    <ExportSheet exam={exam} visible={exportVersion !== null} initialVersion={exportVersion ?? undefined} onClose={() => setExportVersion(null)} onDone={text => setMessage({ tone: 'success', text })} />
    <ConfirmModal visible={confirmVersion} title="Thêm mã đề mới?" description="Hệ thống chọn lại câu hỏi đã duyệt theo cùng ma trận. Các mã đề hiện có được giữ nguyên." confirmTitle="Tạo mã đề" loading={creating} onCancel={() => setConfirmVersion(false)} onConfirm={() => void addVersion()} />
  </AppScreen>;
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  actions: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  notice: { marginTop: spacing.md },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  small: { minHeight: 34, paddingVertical: 4, paddingHorizontal: spacing.md },
  foot: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18, marginTop: spacing.md, textAlign: 'center' },
});
