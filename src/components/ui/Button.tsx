import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from 'react-native';
import type { ReactNode } from 'react';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';

type Props = PressableProps & {
  title: string;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'destructive';
  icon?: ReactNode;
};

export function Button({ title, loading = false, variant = 'primary', icon, disabled, style, ...props }: Props) {
  const palette = useThemeColors();
  const blocked = loading || Boolean(disabled);
  const fill = variant === 'secondary' ? palette.surface : variant === 'destructive' ? palette.danger : palette.accent;
  const foreground = variant === 'secondary' ? palette.text : variant === 'destructive' ? palette.onDanger : palette.onAccent;
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? title}
      accessibilityState={{ ...props.accessibilityState, busy: loading, disabled: blocked }}
      disabled={blocked}
      style={state => [
        styles.base,
        { backgroundColor: fill, borderColor: variant === 'secondary' ? palette.border : fill },
        state.pressed && styles.pressed,
        blocked && styles.disabled,
        typeof style === 'function' ? style(state) : style,
      ]}>
      {loading ? <ActivityIndicator color={foreground} /> : icon}
      <Text style={[styles.label, { color: foreground }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', gap: spacing.sm, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  label: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 22, textAlign: 'center' },
  pressed: { opacity: 0.86 },
  disabled: { opacity: 0.55 },
});
