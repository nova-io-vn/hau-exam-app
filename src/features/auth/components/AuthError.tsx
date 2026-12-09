import { StyleSheet, Text, View } from 'react-native';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { createThemedStyles } from '@/src/theme/createThemedStyles';
export function AuthError({ message }: { message?: string }) {
  const styles = useStyles();
  return message ? <View accessibilityRole="alert" style={styles.box}><Text style={styles.text}>{message}</Text></View> : null; }
const useStyles = createThemedStyles(colors => StyleSheet.create({ box: { backgroundColor: colors.dangerSoft, borderColor: colors.danger, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth, padding: spacing.md }, text: { color: colors.danger, fontSize: typography.label } }));
