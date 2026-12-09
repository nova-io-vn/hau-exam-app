import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppScreen, Button, Card, InfoGrid, SectionHeader } from '@/src/components/ui';
import { AppHeader, ErrorState, IconButton, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useChapterTree, useSubjects } from '@/src/features/catalog/useCatalog';
import { useResource } from '@/src/hooks/useResource';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { formatDateTime } from '@/src/utils/format';
import { labelFor } from '@/src/utils/labels';
import { examApi } from '../api/examApi';
import { levelTotal, levels, rowTotal, rowsFromRules } from '../model/matrixModel';

export function MatrixDetailScreen() { return <RoleGate roles={['SUBJECT_ADMIN']}><MatrixDetailContent /></RoleGate>; }

function MatrixDetailContent() {
  const colors = useThemeColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: matrix, error, loading, refreshing, reload, refresh } = useResource(() => examApi.getMatrix(id), [id]);
  const { subjectName } = useSubjects();
  const tree = useChapterTree(matrix?.subjectId);

  if (loading && !matrix) return <AppScreen><AppHeader title="Chi tiết ma trận" /><ListSkeleton /></AppScreen>;
  if (error || !matrix) return <AppScreen><AppHeader title="Chi tiết ma trận" /><ErrorState title={error || 'Không tìm thấy ma trận'} onRetry={() => void reload()} /></AppScreen>;

  const rows = rowsFromRules(matrix.rules);
  const order = new Map(tree.chapters.map((chapter, index) => [chapter.id, index]));
  const chapters = [...new Set(rows.map(row => row.chapterId))].sort((a, b) => (order.get(a) ?? 999) - (order.get(b) ?? 999));

  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow="Ma trận đề" title={matrix.name} subtitle={subjectName(matrix.subjectId)}
      right={<IconButton icon="create-outline" label="Sửa ma trận" onPress={() => router.push({ pathname: '/exams/matrix/edit/[id]', params: { id: matrix.id } })} />} />
    <Card style={styles.card}>
      <View style={styles.levels}>
        <View style={[styles.levelBox, { backgroundColor: colors.accentSoft }]}><Text style={[styles.levelValue, { color: colors.accent }]}>{matrix.totalQuestions}</Text><Text style={[styles.levelLabel, { color: colors.text }]}>Tổng câu</Text></View>
        {levels.map(level => <View key={level} style={[styles.levelBox, { backgroundColor: colors.muted }]}><Text style={[styles.levelValue, { color: colors.text }]}>{levelTotal(rows, level)}</Text><Text style={[styles.levelLabel, { color: colors.textSecondary }]}>{labelFor(level)}</Text></View>)}
      </View>
      <InfoGrid items={[{ label: 'Số quy tắc', value: matrix.rules.length }, { label: 'Cập nhật', value: formatDateTime(matrix.updatedAt) }]} />
      <Button title="Tạo đề thi từ ma trận này" onPress={() => router.push({ pathname: '/exams/generate', params: { matrixId: matrix.id } })} />
    </Card>

    <SectionHeader title="Phân bổ theo chương" />
    <View style={styles.list}>{chapters.map(chapterId => {
      const chapterRows = rows.filter(row => row.chapterId === chapterId);
      return <Card key={chapterId} style={styles.chapter}>
        <View style={styles.chapterHead}>
          <Text style={[styles.chapterTitle, { color: colors.text }]}>{tree.loading ? 'Đang tải…' : tree.nameOf(chapterId)}</Text>
          <Text style={[styles.count, { color: colors.accent }]}>{chapterRows.reduce((sum, row) => sum + rowTotal(row), 0)} câu</Text>
        </View>
        {chapterRows.map(row => <View key={row.key} style={[styles.row, { borderColor: colors.borderLight }]}>
          <Text numberOfLines={2} style={[styles.rowLabel, { color: colors.textSecondary }]}>{row.knowledgeItemId ? 'Theo đơn vị kiến thức' : row.topicId ? tree.nameOf(row.topicId) : 'Không gắn chủ đề'}</Text>
          <View style={styles.cells}>{levels.map(level => <Text key={level} style={[styles.cell, { color: row[level] ? colors.text : colors.textSecondary }]}>{labelFor(level)} <Text style={styles.bold}>{row[level]}</Text></Text>)}</View>
        </View>)}
      </Card>;
    })}</View>
  </AppScreen>;
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  levels: { flexDirection: 'row', gap: spacing.sm },
  levelBox: { flex: 1, alignItems: 'center', borderRadius: radius.md, paddingVertical: spacing.md },
  levelValue: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28 },
  levelLabel: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 15 },
  list: { gap: spacing.md },
  chapter: { gap: spacing.sm },
  chapterHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.md },
  chapterTitle: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  count: { fontFamily: fonts.semibold, fontSize: typography.label },
  row: { gap: 4, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm },
  rowLabel: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  cells: { flexDirection: 'row', gap: spacing.lg },
  cell: { fontFamily: fonts.regular, fontSize: typography.label },
  bold: { fontFamily: fonts.bold },
});
