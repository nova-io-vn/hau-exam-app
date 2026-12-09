import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';

export function Select({ label, value, placeholder = 'Chọn một mục', onPress, disabled, error }: { label: string; value?: string; placeholder?: string; onPress?: () => void; disabled?: boolean; error?: string }) {
  const colors = useThemeColors();
  return <View style={styles.wrap}>
    <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={value || placeholder} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.control, { borderColor: error ? colors.danger : colors.border, backgroundColor: disabled ? colors.muted : colors.surface }, pressed && { borderColor: colors.accent }]}>
      <Text numberOfLines={1} style={[styles.value, { color: value ? colors.text : colors.textSecondary }]}>{value || placeholder}</Text>
      <Ionicons name="chevron-down" size={18} color={colors.textSecondary} accessible={false} />
    </Pressable>
    {error && <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text>}
  </View>;
}
const styles = StyleSheet.create({ wrap: { gap: spacing.sm }, label: { fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 22 }, control: { minHeight: 48, borderRadius: radius.sm, borderWidth: 1, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }, value: { flex: 1, fontFamily: fonts.regular, fontSize: typography.body }, error: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18 } });
