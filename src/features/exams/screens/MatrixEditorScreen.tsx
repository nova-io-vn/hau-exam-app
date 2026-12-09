import { useEffect, useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppScreen, Button, Card, ChoiceSheet, Input, Notice, Select, Stepper } from '@/src/components/ui';
import { AppHeader, ErrorState, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useAuth } from '@/src/app/providers/AppProviders';
import { catalogLabel } from '@/src/features/catalog/api/catalogApi';
import { useChapterTree, useSubjects } from '@/src/features/catalog/useCatalog';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { labelFor } from '@/src/utils/labels';
import { examApi } from '../api/examApi';
import { levelTotal, levels, matrixPayload, matrixTotal, rowKey, rowTotal, rowsFromRules, type MatrixRow } from '../model/matrixModel';

export function MatrixEditorScreen() { return <RoleGate roles={['SUBJECT_ADMIN']}><MatrixEditor /></RoleGate>; }

const zero = { EASY: 0, MEDIUM: 0, HARD: 0 };

function MatrixEditor() {
  const colors = useThemeColors();
  const router = useRouter();
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { subjects } = useSubjects();
  const [name, setName] = useState('');
  const [facultyId, setFacultyId] = useState(session?.facultyId ?? '');
  const [subjectId, setSubjectId] = useState('');
  const [rows, setRows] = useState<Record<string, MatrixRow>>({});
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pickSubject, setPickSubject] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tree = useChapterTree(subjectId);

  useEffect(() => {
    if (!id) return;
    examApi.getMatrix(id).then(matrix => {
      setName(matrix.name); setFacultyId(matrix.facultyId); setSubjectId(matrix.subjectId);
      const loaded = rowsFromRules(matrix.rules);
      setRows(Object.fromEntries(loaded.map(row => [row.key, row])));
      setOpen(Object.fromEntries(loaded.map(row => [row.chapterId, true])));
    }).catch(cause => setLoadError(normalizeError(cause).message)).finally(() => setLoading(false));
  }, [id]);

  const allRows = Object.values(rows);
  const total = matrixTotal(allRows);
  const subject = subjects.find(item => item.id === subjectId);

  function setCount(chapterId: string, topicId: string | null, knowledgeItemId: string | null, level: keyof typeof zero, value: number) {
    const key = rowKey(chapterId, topicId, knowledgeItemId);
    setRows(current => ({ ...current, [key]: { ...(current[key] ?? { key, chapterId, topicId, knowledgeItemId, ...zero }), [level]: value } }));
    setError(null);
  }

  function chooseSubject(value: string) {
    setPickSubject(false);
    if (value === subjectId) return;
    setSubjectId(value); setRows({}); setOpen({}); setError(null);
  }

  async function save() {
    setError(null);
    let payload;
    try { payload = matrixPayload({ name, facultyId, subjectId, rows: allRows }); } catch (cause) { setError((cause as Error).message); return; }
    setSaving(true);
    try {
      const saved = await examApi.saveMatrix(id ?? null, payload);
      router.replace({ pathname: '/exams/matrix/[id]', params: { id: saved.id } });
    } catch (cause) { setError(normalizeError(cause).message); }
    finally { setSaving(false); }
  }

  const chapterTotals = useMemo(() => Object.fromEntries(tree.chapters.map(chapter => [chapter.id, matrixTotal(allRows.filter(row => row.chapterId === chapter.id))])), [tree.chapters, allRows]);
  // Rows saved against knowledge items are kept as read-only lines.
  const extraRows = allRows.filter(row => row.knowledgeItemId);

  if (loading) return <AppScreen><AppHeader title="Sửa ma trận" /><ListSkeleton /></AppScreen>;
  if (loadError) return <AppScreen><AppHeader title="Sửa ma trận" /><ErrorState title={loadError} /></AppScreen>;

  const line = (label: string, chapterId: string, topicId: string | null, hint?: string) => {
    const row = rows[rowKey(chapterId, topicId, null)] ?? { ...zero };
    return <View key={rowKey(chapterId, topicId, null)} style={[styles.line, { borderColor: colors.borderLight }]}>
      <View style={styles.lineHead}>
        <Text numberOfLines={2} style={[styles.lineTitle, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.lineTotal, { color: rowTotal(row) ? colors.accent : colors.textSecondary }]}>{rowTotal(row)} câu</Text>
      </View>
      {hint && <Text style={[styles.hint, { color: colors.textSecondary }]}>{hint}</Text>}
      <View style={styles.levels}>{levels.map(level => <View key={level} style={styles.level}>
        <Text style={[styles.levelLabel, { color: colors.textSecondary }]}>{labelFor(level)}</Text>
        <Stepper compact label={`${labelFor(level)} – ${label}`} value={row[level]} onChange={value => setCount(chapterId, topicId, null, level, value)} />
      </View>)}</View>
    </View>;
  };

  return <AppScreen scroll>
    <AppHeader eyebrow="Ma trận đề" title={id ? 'Sửa ma trận' : 'Tạo ma trận'} subtitle="Số câu mỗi mã đề theo chương, chủ đề và độ khó." />
    <Card style={styles.card}>
      <Input label="Tên ma trận" placeholder="Ví dụ: Ma trận thi cuối kỳ" value={name} onChangeText={value => { setName(value); setError(null); }} maxLength={200} />
      <Select label="Môn học" value={subject ? catalogLabel(subject) : undefined} placeholder="Chọn môn học" onPress={() => setPickSubject(true)} />
      {subjectId && id ? <Text style={[styles.hint, { color: colors.textSecondary }]}>Đổi môn học sẽ xóa toàn bộ phân bổ hiện tại.</Text> : null}
    </Card>

    <View style={[styles.summary, { backgroundColor: colors.accentSoft }]}>
      <View><Text style={[styles.summaryValue, { color: colors.accent }]}>{total}</Text><Text style={[styles.summaryLabel, { color: colors.text }]}>câu mỗi mã đề</Text></View>
      <View style={styles.summaryLevels}>{levels.map(level => <Text key={level} style={[styles.summaryLabel, { color: colors.text }]}>{labelFor(level)}: <Text style={styles.bold}>{levelTotal(allRows, level)}</Text></Text>)}</View>
    </View>

    {!subjectId ? <Notice>Chọn môn học để hiển thị các chương cần phân bổ.</Notice>
      : tree.loading ? <ListSkeleton />
      : tree.chapters.length === 0 ? <Notice tone="warning">Môn học chưa có chương nào. Hãy thêm chương trong mục Cấu trúc môn học.</Notice>
      : <View style={styles.chapters}>{tree.chapters.map(chapter => {
        const expanded = open[chapter.id] ?? false;
        const topics = tree.topics[chapter.id] ?? [];
        return <Card key={chapter.id} style={styles.chapter}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(current => ({ ...current, [chapter.id]: !expanded }))} style={styles.chapterHead}>
            <View style={styles.flex}>
              <Text style={[styles.chapterTitle, { color: colors.text }]}>{catalogLabel(chapter)}</Text>
              <Text style={[styles.hint, { color: colors.textSecondary }]}>{topics.length} chủ đề · {chapterTotals[chapter.id] || 0} câu</Text>
            </View>
            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} accessible={false} />
          </Pressable>
          {expanded && <View style={styles.lines}>
            {line('Không gắn chủ đề', chapter.id, null, 'Chỉ lấy câu hỏi của chương chưa gắn chủ đề.')}
            {topics.map(topic => line(catalogLabel(topic), chapter.id, topic.id))}
          </View>}
        </Card>;
      })}</View>}

    {extraRows.length > 0 && <Notice tone="info" title="Dòng theo đơn vị kiến thức">{`${extraRows.length} dòng được tạo trên web theo đơn vị kiến thức sẽ được giữ nguyên (${matrixTotal(extraRows)} câu).`}</Notice>}
    {error && <View style={styles.gap}><Notice tone="danger">{error}</Notice></View>}
    <View style={styles.footer}>
      <Button style={styles.flex} title="Hủy" variant="secondary" onPress={() => router.back()} />
      <Button style={styles.flex} title={id ? 'Lưu thay đổi' : 'Tạo ma trận'} loading={saving} onPress={() => void save()} />
    </View>
    <ChoiceSheet visible={pickSubject} title="Chọn môn học" selected={subjectId} choices={subjects.map(item => ({ value: item.id, label: catalogLabel(item) }))} onPick={chooseSubject} onClose={() => setPickSubject(false)} emptyText="Bạn chưa phụ trách môn học nào." />
  </AppScreen>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  card: { gap: spacing.md },
  gap: { marginTop: spacing.md },
  hint: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, borderRadius: radius.lg, padding: spacing.lg, marginVertical: spacing.lg },
  summaryValue: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36 },
  summaryLabel: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 21 },
  summaryLevels: { alignItems: 'flex-end' },
  bold: { fontFamily: fonts.bold },
  chapters: { gap: spacing.md },
  chapter: { padding: 0, overflow: 'hidden' },
  chapterHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  chapterTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  lines: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  line: { gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: spacing.md },
  lineHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  lineTitle: { flex: 1, fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 20 },
  lineTotal: { fontFamily: fonts.semibold, fontSize: typography.caption },
  levels: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs },
  level: { alignItems: 'center', gap: 2 },
  levelLabel: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 15 },
  footer: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
});
