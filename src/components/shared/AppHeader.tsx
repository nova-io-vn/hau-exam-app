import type { ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useSegments } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useAuth } from '@/src/app/providers/AppProviders';
import { roleLabelFor } from '@/src/utils/labels';
import { formatAcademicName } from '@/src/features/profile/utils/academicName';
import { useThemeColors } from '@/src/theme/useThemeColors';

type Props = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  showIdentity?: boolean;
  /** Stack screens get a back button automatically; tab roots never do. */
  back?: boolean;
  right?: ReactNode;
};

export function AppHeader({ title, subtitle, eyebrow, showIdentity = false, back, right }: Props) {
  const { session } = useAuth();
  const palette = useThemeColors();
  const router = useRouter();
  const [group] = useSegments();
  const showBack = back ?? group !== '(tabs)';
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  return (
    <View style={styles.wrap}>
      {(showBack || right) && <View style={styles.toolbar}>
        {showBack ? <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" hitSlop={8} onPress={goBack} style={({ pressed }) => [styles.back, { backgroundColor: palette.surface, borderColor: palette.borderLight }, pressed && { backgroundColor: palette.accentSoft }]}>
          <Ionicons name="chevron-back" size={22} color={palette.text} accessible={false} />
        </Pressable> : <View />}
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>}
      {eyebrow && <Text style={[styles.eyebrow, { color: palette.accent }]}>{eyebrow}</Text>}
      <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>{title}</Text>
      {subtitle && <Text style={[styles.subtitle, { color: palette.textSecondary }]}>{subtitle}</Text>}
      {showIdentity && session && (
        <View style={[styles.identity, { borderColor: palette.border }]}>
          <Text style={[styles.name, { color: palette.text }]}>{formatAcademicName(session)}</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            {[roleLabelFor(session.role), session.facultyName].filter(Boolean).join(' · ')}
          </Text>
        </View>
      )}
    </View>
  );
}

/** Round icon button used in headers and cards. */
export function IconButton({ icon, label, onPress, tone = 'neutral' }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; tone?: 'neutral' | 'accent' | 'danger' }) {
  const palette = useThemeColors();
  const color = tone === 'accent' ? palette.onAccent : tone === 'danger' ? palette.danger : palette.text;
  const backgroundColor = tone === 'accent' ? palette.accent : palette.surface;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} style={({ pressed }) => [styles.back, { backgroundColor, borderColor: tone === 'accent' ? palette.accent : palette.borderLight }, pressed && { opacity: 0.8 }]}>
    <Ionicons name={icon} size={20} color={color} accessible={false} />
  </Pressable>;
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs, marginBottom: spacing.lg },
  toolbar: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  back: { width: 42, height: 42, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  right: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  eyebrow: { fontFamily: fonts.semibold, fontSize: typography.caption, lineHeight: 18, letterSpacing: 0.6, textTransform: 'uppercase' },
  title: { fontFamily: fonts.bold, fontSize: typography.title, lineHeight: 36 },
  subtitle: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 21 },
  identity: { gap: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm, marginTop: spacing.sm },
  name: { fontFamily: fonts.semibold, fontSize: typography.body, lineHeight: 24 },
});
