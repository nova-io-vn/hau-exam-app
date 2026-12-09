import { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppScreen, Button, Card, ChoiceSheet, Input, ListGroup, Notice, Select, Stepper, SwitchRow } from '@/src/components/ui';
import { AppHeader, ErrorState, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useChapterTree, useSubjects } from '@/src/features/catalog/useCatalog';
import { useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { formatPercent } from '@/src/utils/format';
import { labelFor } from '@/src/utils/labels';
import { examApi, type CapacityAnalysis } from '../api/examApi';

export function GenerateExamScreen() { return <RoleGate roles={['SUBJECT_ADMIN']}><GenerateExam /></RoleGate>; }

const MAX_VERSIONS = 50;

function GenerateExam() {
  const colors = useThemeColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ matrixId?: string }>();
  const matrices = useResource(() => examApi.listMatrices());
  const { subjectName } = useSubjects();
  const [matrixId, setMatrixId] = useState(params.matrixId ?? '');
  const [name, setName] = useState('');
  const [examCode, setExamCode] = useState('');
  const [duration, setDuration] = useState(60);
  const [startCode, setStartCode] = useState(101);
  const [count, setCount] = useState(4);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleAnswers, setShuffleAnswers] = useState(true);
  const [replacement, setReplacement] = useState(true);
  const [picking, setPicking] = useState(false);
  const [capacity, setCapacity] = useState<{ key: string; data: CapacityAnalysis | null; error: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const matrix = matrices.data?.find(item => item.id === matrixId);
  const tree = useChapterTree(matrix?.subjectId);
  const endCode = startCode + count - 1;
  const key = matrixId ? `${matrixId}:${startCode}:${endCode}` : '';

  useEffect(() => {
    if (!key) return;
    let active = true;
    const timer = setTimeout(() => {
      examApi.capacity(matrixId, startCode, endCode)
        .then(data => { if (active) setCapacity({ key, data, error: null }); })
        .catch(cause => { if (active) setCapacity({ key, data: null, error: normalizeError(cause).message }); });
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = capacity?.key === key ? capacity : null;

  async function submit() {
    if (lock.current) return;
    setError(null);
    if (!matrixId) { setError('Vui lòng chọn ma trận.'); return; }
    if (!name.trim()) { setError('Vui lòng nhập tên đề thi.'); return; }
    if (!examCode.trim()) { setError('Vui lòng nhập mã đề thi.'); return; }
    lock.current = true; setBusy(true);
    try {
      const exam = await examApi.generate({ name: name.trim(), examCode: examCode.trim(), durationMinutes: duration, matrixId, templateId: null, startCode, endCode, shuffleQuestions, shuffleAnswers, allowQuestionReplacement: replacement });
      router.replace({ pathname: '/exams/[id]', params: { id: exam.id } });
    } catch (cause) { setError(normalizeError(cause).message); }
    finally { lock.current = false; setBusy(false); }
  }

  if (matrices.loading && !matrices.data) return <AppScreen><AppHeader title="Tạo đề thi" /><ListSkeleton /></AppScreen>;
  if (matrices.error) return <AppScreen><AppHeader title="Tạo đề thi" /><ErrorState title={matrices.error} onRetry={() => void matrices.reload()} /></AppScreen>;

  return <AppScreen scroll>
    <AppHeader eyebrow="Đề thi" title="Tạo đề thi" subtitle="Chọn câu hỏi đã duyệt theo ma trận và sinh nhiều mã đề." />
    <Card style={styles.card}>
      <Select label="Ma trận" value={matrix ? `${matrix.name} · ${matrix.totalQuestions} câu` : undefined} placeholder="Chọn ma trận" onPress={() => setPicking(true)} />
      {matrix && <Text style={[styles.hint, { color: colors.textSecondary }]}>{subjectName(matrix.subjectId)}</Text>}
      <Input label="Tên đề thi" placeholder="Ví dụ: Đề thi cuối kỳ Cơ sở dữ liệu" value={name} onChangeText={setName} maxLength={200} />
      <Input label="Mã đề thi" placeholder="Ví dụ: CSDL-CK-2026" value={examCode} onChangeText={setExamCode} maxLength={50} autoCapitalize="characters" />
      <Stepper label="Thời gian làm bài (phút)" value={duration} onChange={setDuration} min={5} max={600} step={5} />
    </Card>

    <Text style={[styles.section, { color: colors.text }]}>Mã đề</Text>
    <Card style={styles.card}>
      <Stepper label="Mã đề bắt đầu" value={startCode} onChange={setStartCode} min={1} max={9999} />
      <Stepper label="Số mã đề" value={count} onChange={setCount} min={1} max={MAX_VERSIONS} />
      <Text style={[styles.hint, { color: colors.textSecondary }]}>Sẽ tạo các mã {count > 1 ? `${startCode} đến ${endCode}` : startCode}.</Text>
    </Card>

    <Text style={[styles.section, { color: colors.text }]}>Tùy chọn</Text>
    <ListGroup>
      <SwitchRow first title="Trộn thứ tự câu hỏi" value={shuffleQuestions} onChange={setShuffleQuestions} />
      <SwitchRow title="Trộn thứ tự đáp án" value={shuffleAnswers} onChange={setShuffleAnswers} />
      <SwitchRow title="Cho phép dùng lại câu hỏi" description="Khi ngân hàng không đủ câu để các mã đề khác nhau hoàn toàn." value={replacement} onChange={setReplacement} />
    </ListGroup>

    {matrix && <View style={styles.gap}>
      {!current ? <Notice>Đang kiểm tra số câu hỏi đã duyệt…</Notice>
        : current.error ? <Notice tone="warning" title="Chưa kiểm tra được ngân hàng câu hỏi">{current.error}</Notice>
        : current.data && (current.data.canGenerate
          ? <Notice tone={current.data.completeUniquenessPossible ? 'success' : 'warning'} title={current.data.completeUniquenessPossible ? 'Đủ câu hỏi cho các mã đề khác nhau' : 'Có thể tạo nhưng sẽ dùng lại câu hỏi'}>
              {current.data.warning || `${current.data.approvedCandidateCount} câu đã duyệt phù hợp · ước tính dùng lại ${formatPercent(current.data.estimatedReuseRate, 1)}.`}
            </Notice>
          : <Notice tone="danger" title="Không đủ câu hỏi đã duyệt">
              <View style={styles.shortages}>{(current.data.shortages.length ? current.data.shortages : current.data.buckets.filter(item => item.missing > 0)).map(item => <Text key={`${item.ruleId}-${item.difficulty}`} style={[styles.hint, { color: colors.text }]}>• {tree.nameOf(item.chapterId)}{item.topicId ? ` › ${tree.nameOf(item.topicId)}` : ''} · {labelFor(item.difficulty)}: cần {item.required}, có {item.available}</Text>)}</View>
            </Notice>)}
    </View>}

    {error && <View style={styles.gap}><Notice tone="danger" title="Không thể tạo đề thi">{error}</Notice></View>}
    <Button style={styles.submit} title={`Tạo ${count} mã đề`} loading={busy} disabled={Boolean(current?.data && !current.data.canGenerate)} onPress={() => void submit()} />
    <ChoiceSheet visible={picking} title="Chọn ma trận" selected={matrixId} onClose={() => setPicking(false)} onPick={value => { setMatrixId(value); setPicking(false); }}
      choices={(matrices.data ?? []).map(item => ({ value: item.id, label: item.name, description: `${subjectName(item.subjectId)} · ${item.totalQuestions} câu` }))} emptyText="Chưa có ma trận. Hãy tạo ma trận trước." />
  </AppScreen>;
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  section: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, marginTop: spacing.xl, marginBottom: spacing.sm },
  hint: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18 },
  gap: { marginTop: spacing.lg },
  shortages: { gap: 2, marginTop: spacing.xs },
  submit: { marginTop: spacing.xl },
});
