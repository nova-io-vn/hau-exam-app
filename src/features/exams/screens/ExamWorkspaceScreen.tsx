import { useCallback, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppScreen, Card, SegmentedControl, StatusBadge } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useSubjects } from '@/src/features/catalog/useCatalog';
import { useResource } from '@/src/hooks/useResource';
import { createThemedStyles } from '@/src/theme/createThemedStyles';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { examApi } from '../api/examApi';
import { formatDateTime } from '@/src/utils/format';

export function ExamWorkspaceScreen() {
  return <RoleGate roles={['SUBJECT_ADMIN']}><ExamWorkspaceContent /></RoleGate>;
}

function ExamWorkspaceContent() {
  const styles = useStyles();
  const colors = useThemeColors();
  const router = useRouter();
  const [tab, setTab] = useState<'exams' | 'matrices'>('exams');
  const { subjectName } = useSubjects();
  const { data, error, loading, refreshing, reload, refresh } = useResource(async () => {
    const [matrices, exams] = await Promise.all([examApi.listMatrices(), examApi.listExams()]);
    return { matrices: [...matrices].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), exams: [...exams].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
  });
  // Lists change after creating a matrix or an exam on another screen; refresh when returning.
  const firstFocus = useRef(true);
  useFocusEffect(useCallback(() => { if (firstFocus.current) { firstFocus.current = false; return; } void refresh(); }, [refresh]));

  const actions = <View style={styles.actions}>
    <Pressable accessibilityRole="button" onPress={() => router.push('/exams/generate')} style={({ pressed }) => [styles.action, { backgroundColor: colors.accent }, pressed && styles.pressed]}>
      <Ionicons name="sparkles-outline" size={20} color={colors.onAccent} accessible={false} />
      <Text style={[styles.actionTitle, { color: colors.onAccent }]}>Tạo đề thi</Text>
      <Text style={[styles.actionText, { color: colors.onAccent }]}>Sinh nhiều mã đề từ ma trận</Text>
    </Pressable>
    <Pressable accessibilityRole="button" onPress={() => router.push('/exams/matrix/new')} style={({ pressed }) => [styles.action, { backgroundColor: colors.surface, borderColor: colors.borderLight, borderWidth: StyleSheet.hairlineWidth }, pressed && styles.pressed]}>
      <Ionicons name="grid-outline" size={20} color={colors.accent} accessible={false} />
      <Text style={[styles.actionTitle, { color: colors.text }]}>Tạo ma trận</Text>
      <Text style={[styles.actionText, { color: colors.textSecondary }]}>Phân bổ câu theo chương, độ khó</Text>
    </Pressable>
  </View>;

  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow="Đề thi" title="Ma trận và đề thi" subtitle="Lập ma trận, sinh mã đề và xuất PDF theo mẫu của trường." />
    {actions}
    <SegmentedControl value={tab} onChange={setTab} options={[{ value: 'exams', label: `Đề thi${data ? ` (${data.exams.length})` : ''}` }, { value: 'matrices', label: `Ma trận${data ? ` (${data.matrices.length})` : ''}` }]} />
    <View style={styles.list}>
      {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState title={error} onRetry={() => void reload()} /> : tab === 'exams' ? (
        data?.exams.length ? data.exams.map(exam => <Pressable key={exam.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/exams/[id]', params: { id: exam.id } })} style={({ pressed }) => pressed && styles.pressed}>
          <Card style={styles.card}>
            <View style={styles.cardTop}>
              <View style={[styles.badgeIcon, { backgroundColor: colors.accentSoft }]}><Ionicons name="document-text-outline" size={20} color={colors.accent} accessible={false} /></View>
              <View style={styles.copy}>
                <Text numberOfLines={2} style={styles.title}>{exam.name}</Text>
                <Text numberOfLines={1} style={styles.meta}>{subjectName(exam.subjectId)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} accessible={false} />
            </View>
            <View style={styles.chips}>
              {exam.examCode ? <StatusBadge label={exam.examCode} /> : null}
              <StatusBadge label={`${exam.versions.length} mã đề`} tone="success" />
              {exam.durationMinutes ? <StatusBadge label={`${exam.durationMinutes} phút`} /> : null}
            </View>
            <Text style={styles.meta}>Tạo lúc {formatDateTime(exam.createdAt)}</Text>
          </Card>
        </Pressable>) : <EmptyState icon="document-text-outline" title="Chưa có đề thi" description="Tạo đề thi từ một ma trận để bắt đầu." />
      ) : (
        data?.matrices.length ? data.matrices.map(matrix => <Pressable key={matrix.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/exams/matrix/[id]', params: { id: matrix.id } })} style={({ pressed }) => pressed && styles.pressed}>
          <Card style={styles.card}>
            <View style={styles.cardTop}>
              <View style={[styles.badgeIcon, { backgroundColor: colors.successSoft }]}><Ionicons name="grid-outline" size={20} color={colors.success} accessible={false} /></View>
              <View style={styles.copy}>
                <Text numberOfLines={2} style={styles.title}>{matrix.name}</Text>
                <Text numberOfLines={1} style={styles.meta}>{subjectName(matrix.subjectId)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} accessible={false} />
            </View>
            <View style={styles.chips}>
              <StatusBadge label={`${matrix.totalQuestions} câu`} tone="success" />
              <StatusBadge label={`${matrix.rules.length} quy tắc`} />
            </View>
            <Text style={styles.meta}>Cập nhật {formatDateTime(matrix.updatedAt)}</Text>
          </Card>
        </Pressable>) : <EmptyState icon="grid-outline" title="Chưa có ma trận" description="Ma trận quy định số câu theo chương và độ khó cho mỗi mã đề." />
      )}
    </View>
  </AppScreen>;
}

const useStyles = createThemedStyles(colors => StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  action: { flex: 1, gap: spacing.xs, borderRadius: radius.lg, padding: spacing.lg, minHeight: 112 },
  actionTitle: { fontFamily: fonts.bold, fontSize: typography.body, lineHeight: 22, marginTop: spacing.xs },
  actionText: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17, opacity: 0.9 },
  pressed: { opacity: 0.85 },
  list: { gap: spacing.md, marginTop: spacing.lg },
  card: { gap: spacing.md },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badgeIcon: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  title: { color: colors.text, fontFamily: fonts.bold, fontSize: typography.body, lineHeight: 22 },
  meta: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
}));
