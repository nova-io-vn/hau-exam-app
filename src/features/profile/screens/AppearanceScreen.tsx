import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/src/components/shared';
import { AppScreen } from '@/src/components/ui';
import { useAppTheme, type ThemePreference } from '@/src/theme/ThemePreferenceProvider';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';

const options = [
  { value: 'light', label: 'Sáng', description: 'Luôn dùng giao diện sáng', icon: 'sunny-outline' },
  { value: 'dark', label: 'Tối', description: 'Luôn dùng giao diện tối', icon: 'moon-outline' },
  { value: 'system', label: 'Theo hệ thống', description: 'Tự động theo cài đặt thiết bị', icon: 'phone-portrait-outline' },
] as const satisfies readonly {
  value: ThemePreference;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}[];

export function AppearanceScreen() {
  const { preference, setPreference, palette } = useAppTheme();
  return (
    <AppScreen scroll>
      <AppHeader title="Giao diện" subtitle="Tùy chọn tài khoản" />
      <View accessibilityRole="radiogroup" accessibilityLabel="Chế độ hiển thị" style={styles.list}>
        {options.map(({ value, label, description, icon }) => {
          const checked = preference === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              onPress={() => setPreference(value)}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: pressed ? palette.muted : palette.surface,
                  borderColor: checked ? palette.accent : palette.borderLight,
                },
              ]}>
              <View style={[styles.icon, { backgroundColor: palette.accentSoft }]}>
                <Ionicons name={icon} size={22} color={palette.accent} accessible={false} />
              </View>
              <View style={styles.copy}>
                <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
                <Text style={[styles.description, { color: palette.textSecondary }]}>{description}</Text>
              </View>
              <Ionicons name={checked ? 'radio-button-on' : 'radio-button-off'} size={22}
                color={checked ? palette.accent : palette.textSecondary} accessible={false} />
            </Pressable>
          );
        })}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  option: { alignItems: 'center', borderWidth: 1, borderRadius: radius.lg, flexDirection: 'row', gap: spacing.md, padding: spacing.lg },
  icon: { alignItems: 'center', justifyContent: 'center', width: 42, height: 42, borderRadius: radius.md },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs },
  label: { fontSize: typography.body, fontFamily: fonts.semibold },
  description: { fontSize: typography.caption, lineHeight: 18 },
});
