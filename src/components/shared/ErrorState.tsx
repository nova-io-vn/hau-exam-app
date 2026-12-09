import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/src/components/ui/Button';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
export function ErrorState({ title = 'Không thể tải dữ liệu', onRetry }: { title?: string; onRetry?: () => void }) {
  const colors = useThemeColors();
  return <View accessibilityRole="alert" style={styles.wrap}>
    <View style={[styles.icon, { backgroundColor: colors.dangerSoft }]}><Ionicons name="cloud-offline-outline" size={24} color={colors.danger} accessible={false} /></View>
    <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
    {onRetry && <Button title="Thử lại" variant="secondary" onPress={onRetry} />}
  </View>;
}
const styles = StyleSheet.create({ wrap: { alignItems: 'center', gap: spacing.md, padding: spacing.xxl }, icon: { width: 52, height: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' }, title: { fontFamily: fonts.semibold, fontSize: typography.body, lineHeight: 23, textAlign: 'center' } });
