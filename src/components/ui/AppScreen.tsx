import { PropsWithChildren } from 'react';
import { useSegments } from 'expo-router';
import { ScrollView, StyleSheet, View, ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';

export function AppScreen({ children, scroll = false, ...props }: PropsWithChildren<ViewProps & { scroll?: boolean }>) {
  const colors = useThemeColors();
  const [group] = useSegments();
  const edges = group === '(tabs)' ? ['top', 'left', 'right'] as const : undefined;
  const content = scroll
    ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>{children}</ScrollView>
    : <View style={styles.content}>{children}</View>;
  return <SafeAreaView edges={edges} style={[styles.safe, { backgroundColor: colors.background }]} {...props}>{content}</SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1, padding: spacing.lg },
  scrollContent: { flexGrow: 1, padding: spacing.lg },
});
