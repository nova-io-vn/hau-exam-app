/* eslint-disable react-hooks/set-state-in-effect -- forms reset when opened and data loads on input change, as in the existing screens. */
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppScreen, Card, ChoiceSheet, Notice, SectionHeader, Select, StatTile } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useResource } from '@/src/hooks/useResource';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { formatPercent } from '@/src/utils/format';
import { labelFor } from '@/src/utils/labels';
import { catalogApi, catalogLabel, type CoverageSummary } from '../api/catalogApi';
import { useSubjects } from '../useCatalog';

export function CoverageScreen() { return <RoleGate roles={['SUBJECT_ADMIN']}><Coverage /></RoleGate>; }

function Progress({ value }: { value: number }) {
  const colors = useThemeColors();
  const pct = Math.max(0, Math.min(100, value || 0));
  const color = pct >= 80 ? colors.success : pct >= 50 ? colors.warning : colors.danger;
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }} style={[styles.track, { backgroundColor: colors.muted }]}><View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} /></View>;
}

function SummaryLine({ summary }: { summary: CoverageSummary }) {
  const colors = useThemeColors();
  return <View style={styles.summary}>
    <View style={styles.summaryHead}>
      <Text style={[styles.meta, { color: colors.textSecondary }]}>{summary.coveredKnowledgeItems}/{summary.totalKnowledgeItems} đơn vị kiến thức · {summary.approvedQuestionCount} câu đã duyệt</Text>
      <Text style={[styles.pct, { color: colors.text }]}>{formatPercent(summary.coveragePercentage)}</Text>
    </View>
    <Progress value={summary.coveragePercentage} />
  </View>;
}

function Coverage() {
  const colors = useThemeColors();
  const params = useLocalSearchParams<{ subjectId?: string }>();
  const { subjects } = useSubjects();
  const [subjectId, setSubjectId] = useState(params.subjectId ?? '');
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  useEffect(() => { if (!subjectId && subjects[0]) setSubjectId(subjects[0].id); }, [subjects, subjectId]);
  const { data, error, loading, refreshing, reload, refresh } = useResource(() => (subjectId ? catalogApi.coverage(subjectId) : Promise.resolve(null)), [subjectId]);
  const subject = subjects.find(item => item.id === subjectId);

  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow="Báo cáo" title="Độ phủ kiến thức" subtitle="Tỉ lệ đơn vị kiến thức đã có câu hỏi được duyệt." />
    <Select label="Môn học" value={subject ? catalogLabel(subject) : undefined} placeholder="Chọn môn học" onPress={() => setPicking(true)} />
    <View style={styles.gap}>
      {!subjectId ? <EmptyState icon="pie-chart-outline" title="Chọn môn học" />
        : loading && !data ? <ListSkeleton />
        : error ? <ErrorState title={error} onRetry={() => void reload()} />
        : data && <>
          <View style={styles.tiles}>
            <StatTile icon="pie-chart-outline" label="Độ phủ" value={formatPercent(data.overall.coveragePercentage)} tone={data.overall.coveragePercentage >= 80 ? 'success' : 'warning'} />
            <StatTile icon="checkmark-done-outline" label="Câu đã duyệt" value={data.overall.approvedQuestionCount} tone="success" />
            <StatTile icon="alert-circle-outline" label="Đơn vị thiếu câu" value={data.missingKnowledge.length} tone={data.missingKnowledge.length ? 'danger' : 'success'} />
          </View>
          <Card style={styles.card}><SummaryLine summary={data.overall} />
            {data.overall.difficultyTarget?.targetQuestionCount ? <Text style={[styles.meta, { color: colors.textSecondary }]}>Đạt mục tiêu độ khó: {data.overall.difficultyTarget.satisfiedKnowledgeItems}/{data.overall.difficultyTarget.configuredKnowledgeItems} đơn vị ({formatPercent(data.overall.difficultyTarget.percentage)})</Text> : null}
          </Card>
          {data.legacyQuestionsWithoutKnowledgeItem > 0 && <View style={styles.gap}><Notice tone="info">{`${data.legacyQuestionsWithoutKnowledgeItem} câu hỏi chưa gắn đơn vị kiến thức nên không được tính vào độ phủ.`}</Notice></View>}

          <SectionHeader title="Theo chương" />
          {data.chapters.length === 0 ? <EmptyState title="Môn học chưa có đơn vị kiến thức" description="Thêm đơn vị kiến thức trên web để theo dõi độ phủ." /> : <View style={styles.list}>{data.chapters.map(chapter => {
            const expanded = open[chapter.chapterId] ?? false;
            return <Card key={chapter.chapterId} style={styles.card}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(current => ({ ...current, [chapter.chapterId]: !expanded }))} style={styles.row}>
                <Text style={[styles.title, { color: colors.text }]}>{chapter.chapterCode ? `${chapter.chapterCode} · ` : ''}{chapter.chapterName}</Text>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSecondary} accessible={false} />
              </Pressable>
              <SummaryLine summary={chapter.coverage} />
              {expanded && chapter.topics.map(topic => <View key={topic.topicId} style={[styles.topic, { borderColor: colors.borderLight }]}>
                <Text style={[styles.topicTitle, { color: colors.text }]}>{topic.topicName}</Text>
                <SummaryLine summary={topic.coverage} />
                {topic.knowledgeItems.map(item => <View key={item.knowledgeItemId} style={styles.item}>
                  <Ionicons name={item.coverageStatus === 'COVERED' ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={item.coverageStatus === 'COVERED' ? colors.success : colors.danger} accessible={false} />
                  <Text style={[styles.itemText, { color: colors.text }]}>{item.knowledgeItemName}</Text>
                  <Text style={[styles.meta, { color: colors.textSecondary }]}>{item.easyCount}/{item.mediumCount}/{item.hardCount}</Text>
                </View>)}
              </View>)}
            </Card>;
          })}</View>}

          {data.missingKnowledge.length > 0 && <>
            <SectionHeader title="Cần bổ sung câu hỏi" count={data.missingKnowledge.length} />
            <Card style={styles.card}>{data.missingKnowledge.map(item => <View key={item.knowledgeItemId} style={styles.missing}>
              <Text style={[styles.itemText, { color: colors.text }]}>{item.knowledgeItemName}</Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>{item.chapterName}{item.topicName ? ` › ${item.topicName}` : ''} · {item.approvedQuestionCount} câu{item.missingDifficultyTargets?.length ? ` · thiếu ${item.missingDifficultyTargets.map(labelFor).join(', ')}` : ''}</Text>
            </View>)}</Card>
          </>}
          <Text style={[styles.legend, { color: colors.textSecondary }]}>Số câu theo Dễ/Trung bình/Khó hiển thị bên phải mỗi đơn vị kiến thức.</Text>
        </>}
    </View>
    <ChoiceSheet visible={picking} title="Chọn môn học" selected={subjectId} choices={subjects.map(item => ({ value: item.id, label: catalogLabel(item) }))} onPick={value => { setSubjectId(value); setPicking(false); setOpen({}); }} onClose={() => setPicking(false)} />
  </AppScreen>;
}

const styles = StyleSheet.create({
  gap: { marginTop: spacing.lg },
  tiles: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  card: { gap: spacing.sm },
  list: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  summary: { gap: 6 },
  summaryHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  pct: { fontFamily: fonts.bold, fontSize: typography.label },
  meta: { flexShrink: 1, fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  topic: { gap: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm, marginTop: spacing.xs },
  topicTitle: { fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 20 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 2 },
  itemText: { flex: 1, fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 20 },
  missing: { gap: 2, paddingVertical: 4 },
  legend: { fontFamily: fonts.regular, fontSize: typography.caption, textAlign: 'center', marginTop: spacing.lg },
});
