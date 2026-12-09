import { PropsWithChildren } from 'react';
import { useSegments } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View, ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';

type Props = ViewProps & { scroll?: boolean; refreshing?: boolean; onRefresh?: () => void };

export function AppScreen({ children, scroll = false, refreshing, onRefresh, ...props }: PropsWithChildren<Props>) {
  const colors = useThemeColors();
  const [group] = useSegments();
  const inTabs = group === '(tabs)';
  const edges = inTabs ? ['top', 'left', 'right'] as const : undefined;
  const content = scroll
    ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scrollContent, inTabs && styles.tabPadding]} refreshControl={onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} /> : undefined}>{children}</ScrollView>
    : <View style={styles.content}>{children}</View>;
  return <SafeAreaView edges={edges} style={[styles.safe, { backgroundColor: colors.background }]} {...props}>{content}</SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1, padding: spacing.lg },
  scrollContent: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xxl },
  tabPadding: { paddingBottom: 120 },
});
