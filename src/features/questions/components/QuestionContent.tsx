import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '@/src/components/ui';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { labelFor } from '@/src/utils/labels';
import type { Question } from '../api/questionApi';
import { plainText } from '@/src/utils/richText';

export function QuestionContent({ question }: { question: Question }) {
  const palette = useThemeColors();
  return (
    <View style={styles.section}>
      <View style={styles.tags}>
        <StatusBadge label={question.status} tone={question.status === 'APPROVED' ? 'success' : 'neutral'} />
        <StatusBadge label={question.difficulty} />
      </View>
      <Text style={[styles.prompt, { color: palette.text }]}>{plainText(question.content)}</Text>
      {!!question.imageUrl && <Image accessibilityLabel="Ảnh câu hỏi" source={question.imageUrl} contentFit="contain" style={styles.illustration} />}
      <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>Phương án trả lời</Text>
      {question.options.map(option => (
        <View key={option.id || option.label} style={[styles.option, {
          borderColor: option.correct ? palette.success : palette.border,
          backgroundColor: option.correct ? palette.successSoft : palette.surface,
        }]}>
          <View style={styles.optionRow}>
            <View style={[styles.letter, { backgroundColor: option.correct ? palette.success : palette.accentSoft }]}>
              <Text style={[styles.heading, { color: option.correct ? palette.surface : palette.accent }]}>{option.label}</Text>
            </View>
            <View style={styles.optionCopy}>
              {!!option.content && <Text style={[styles.body, { color: palette.text }]}>{plainText(option.content)}</Text>}
              {option.correct && <Text style={[styles.meta, { color: palette.success }]}>Đáp án đúng</Text>}
            </View>
            {option.correct && <Ionicons name="checkmark-circle" size={20} color={palette.success} accessible={false} />}
          </View>
          {!!option.imageUrl && <Image accessibilityLabel={`Ảnh phương án ${option.label}`} source={option.imageUrl} style={styles.optionImage} contentFit="contain" />}
        </View>
      ))}
      <Text style={[styles.meta, { color: palette.textSecondary }]}>{[labelFor(question.type), labelFor(question.source)].join(' · ')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  prompt: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 27, marginBottom: spacing.sm },
  heading: { fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 22 },
  illustration: { width: '100%', height: 170 },
  option: { gap: spacing.sm, minHeight: 54, padding: spacing.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  optionCopy: { flex: 1, minWidth: 0 },
  letter: { minWidth: 28, minHeight: 30, paddingHorizontal: spacing.xs, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  body: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 23 },
  meta: { fontFamily: fonts.semibold, fontSize: typography.caption, lineHeight: 18 },
  optionImage: { width: '100%', height: 105 },
});
