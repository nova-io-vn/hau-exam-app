import { StyleSheet, Text, View } from 'react-native';
import { fonts, spacing, typography } from '@/src/theme/tokens';
import { useAuth } from '@/src/app/providers/AppProviders';
import { roleLabelFor } from '@/src/utils/labels';
import { formatAcademicName } from '@/src/features/profile/utils/academicName';
import { useThemeColors } from '@/src/theme/useThemeColors';

type Props = { title: string; subtitle?: string; showIdentity?: boolean };

export function AppHeader({ title, subtitle, showIdentity = false }: Props) {
  const { session } = useAuth();
  const palette = useThemeColors();
  const faculty = session?.facultyName;
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>{title}</Text>
      {subtitle && <Text style={[styles.subtitle, { color: palette.textSecondary }]}>{subtitle}</Text>}
      {showIdentity && session && (
        <View style={[styles.identity, { borderColor: palette.border }]}>
          <Text style={[styles.name, { color: palette.text }]}>{formatAcademicName(session)}</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            {[roleLabelFor(session.role), faculty].filter(Boolean).join(' · ')}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs, marginBottom: spacing.lg },
  title: { fontFamily: fonts.bold, fontSize: typography.title, lineHeight: 38 },
  subtitle: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 22 },
  identity: { gap: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm, marginTop: spacing.sm },
  name: { fontFamily: fonts.semibold, fontSize: typography.body, lineHeight: 24 },
});
