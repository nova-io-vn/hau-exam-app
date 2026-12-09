import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { AppScreen, Button, Card, Notice, StatusBadge } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { questionApi, type Question } from '@/src/features/questions/api/questionApi';
import { useResource } from '@/src/hooks/useResource';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { labelFor } from '@/src/utils/labels';
import { plainText } from '@/src/utils/richText';
import { examApi, versionCode } from '../api/examApi';
import { ExportSheet } from '../components/ExportSheet';

export function ExamVersionScreen() { return <RoleGate roles={['SUBJECT_ADMIN']}><ExamVersionContent /></RoleGate>; }

function ExamVersionContent() {
  const colors = useThemeColors();
  const { id, version } = useLocalSearchParams<{ id: string; version: string }>();
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showAnswers, setShowAnswers] = useState(false);
  const { data, error, loading, reload } = useResource(async () => {
    const exam = await examApi.getExam(id);
    const selected = exam.versions.find(item => String(versionCode(item)) === String(version)) ?? null;
    const refs = [...(selected?.questions ?? [])].sort((a, b) => a.position - b.position);
    const questions = await Promise.all(refs.map(async ref => ({ ref, question: await questionApi.get(ref.questionId).catch(() => null as Question | null) })));
    return { exam, selected, questions };
  }, [id, version]);

  if (loading && !data) return <AppScreen><AppHeader title={`Mã đề ${version}`} /><ListSkeleton /></AppScreen>;
  if (error || !data) return <AppScreen><AppHeader title={`Mã đề ${version}`} /><ErrorState title={error || 'Không tải được mã đề'} onRetry={() => void reload()} /></AppScreen>;
  if (!data.selected) return <AppScreen><AppHeader title={`Mã đề ${version}`} /><EmptyState title="Không tìm thấy mã đề" /></AppScreen>;

  const missing = data.questions.filter(item => !item.question).length;
  return <AppScreen scroll>
    <AppHeader eyebrow={data.exam.name} title={`Mã đề ${version}`} subtitle={`${data.questions.length} câu · nội dung hiện tại trong ngân hàng câu hỏi`} />
    <View style={styles.actions}>
      <Button style={styles.flex} title="Xuất PDF" onPress={() => setExporting(true)} />
      <Button style={styles.flex} title={showAnswers ? 'Ẩn đáp án' : 'Hiện đáp án'} variant="secondary" onPress={() => setShowAnswers(value => !value)} />
    </View>
    {message && <View style={styles.gap}><Notice tone="success">{message}</Notice></View>}
    {missing > 0 && <View style={styles.gap}><Notice tone="warning">{`${missing} câu không còn truy cập được. PDF sẽ báo lỗi cho đến khi câu hỏi được khôi phục.`}</Notice></View>}
    <View style={styles.list}>{data.questions.map(({ ref, question }) => <Card key={ref.id} style={styles.card}>
      <View style={styles.head}>
        <Text style={[styles.position, { color: colors.accent }]}>Câu {ref.position}</Text>
        {question && <StatusBadge label={labelFor(question.difficulty)} tone={question.difficulty === 'HARD' ? 'danger' : question.difficulty === 'EASY' ? 'success' : 'warning'} />}
      </View>
      {question ? <>
        <Text style={[styles.content, { color: colors.text }]}>{plainText(question.content)}</Text>
        {!!question.imageUrl && <Image source={question.imageUrl} contentFit="contain" style={styles.image} accessibilityLabel={`Ảnh câu ${ref.position}`} />}
        <View style={styles.options}>{[...question.options].sort((a, b) => a.sortOrder - b.sortOrder).map(option => {
          const correct = showAnswers && option.correct;
          return <View key={option.id || option.label} style={[styles.option, { borderColor: correct ? colors.success : colors.borderLight, backgroundColor: correct ? colors.successSoft : colors.surface }]}>
            <Text style={[styles.label, { color: correct ? colors.success : colors.accent }]}>{option.label}.</Text>
            <View style={styles.flex}>
              <Text style={[styles.optionText, { color: colors.text }]}>{plainText(option.content)}</Text>
              {!!option.imageUrl && <Image source={option.imageUrl} contentFit="contain" style={styles.optionImage} accessibilityLabel={`Ảnh phương án ${option.label}`} />}
            </View>
          </View>;
        })}</View>
      </> : <Text style={[styles.optionText, { color: colors.danger }]}>Không tải được câu hỏi này (có thể đã bị lưu trữ hoặc ngoài phạm vi khoa).</Text>}
    </Card>)}</View>
    <ExportSheet exam={data.exam} visible={exporting} initialVersion={versionCode(data.selected)} onClose={() => setExporting(false)} onDone={setMessage} />
  </AppScreen>;
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1, minWidth: 0 },
  gap: { marginTop: spacing.md },
  list: { gap: spacing.md, marginTop: spacing.lg },
  card: { gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  position: { fontFamily: fonts.bold, fontSize: typography.label },
  content: { fontFamily: fonts.regular, fontSize: typography.body, lineHeight: 24 },
  image: { width: '100%', height: 180, borderRadius: radius.md },
  options: { gap: spacing.sm },
  option: { flexDirection: 'row', gap: spacing.sm, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  label: { fontFamily: fonts.bold, fontSize: typography.label, lineHeight: 21 },
  optionText: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 21 },
  optionImage: { width: '100%', height: 110, marginTop: spacing.sm, borderRadius: radius.sm },
});
