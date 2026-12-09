import { PropsWithChildren } from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { radius, shadows, spacing } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
export function Card({ children, style, ...props }: PropsWithChildren<ViewProps>) { const colors = useThemeColors(); return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderLight }, style]} {...props}>{children}</View>; }
const styles = StyleSheet.create({ card: { ...shadows.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: StyleSheet.hairlineWidth } });
