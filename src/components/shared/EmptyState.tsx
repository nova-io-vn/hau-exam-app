import type { ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
export function EmptyState({ title, description, icon = 'file-tray-outline', action }: { title: string; description?: string; icon?: keyof typeof Ionicons.glyphMap; action?: ReactNode }) {
  const colors = useThemeColors();
  return <View style={styles.wrap}>
    <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}><Ionicons name={icon} size={26} color={colors.accent} accessible={false} /></View>
    <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
    {description && <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>}
    {action}
  </View>;
}
const styles = StyleSheet.create({ wrap: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg }, icon: { width: 56, height: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs }, title: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 25, textAlign: 'center' }, description: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 21, textAlign: 'center' } });
