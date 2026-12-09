import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/src/components/shared';
import { AppScreen, Card } from '@/src/components/ui';
import { useAppTheme, type ThemePreference } from '@/src/theme/ThemePreferenceProvider';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';

const themes: { value: ThemePreference; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'light', label: 'Sáng', icon: 'sunny-outline' },
  { value: 'dark', label: 'Tối', icon: 'moon-outline' },
  { value: 'system', label: 'Theo thiết bị', icon: 'phone-portrait-outline' },
];

export function SettingsScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const colors = theme.palette;
  return <AppScreen scroll>
    <AppHeader title="Cài đặt tài khoản" subtitle="Tùy chỉnh trải nghiệm và thông tin đăng nhập" showIdentity={false} />
    <View style={styles.group}>
      <Text style={[styles.heading, { color: colors.text }]}>Giao diện</Text>
      <Card style={styles.card}>
        <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Chế độ hiển thị">
          {themes.map(item => {
            const selected = theme.preference === item.value;
            return <Pressable key={item.value} accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={() => theme.setPreference(item.value)} style={[styles.themeOption, { backgroundColor: selected ? colors.accentSoft : colors.surface, borderColor: selected ? colors.accent : colors.border }]}>
              <Ionicons name={item.icon} size={20} color={selected ? colors.accent : colors.textSecondary} />
              <Text style={[styles.optionLabel, { color: colors.text }]}>{item.label}</Text>
              {selected && <Ionicons name="checkmark-circle" size={18} color={colors.accent} />}
            </Pressable>;
          })}
        </View>
      </Card>
    </View>
    <View style={styles.group}>
      <Text style={[styles.heading, { color: colors.text }]}>Ngôn ngữ</Text>
      <Card style={styles.card}>
        {(['vi', 'en'] as const).map((locale, index) => {
          const selected = theme.locale === locale;
          return <Pressable key={locale} accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={() => theme.setLocale(locale)} style={[styles.languageRow, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }]}>
            <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}><Ionicons name="globe-outline" size={19} color={colors.accent} /></View>
            <Text style={[styles.optionLabel, styles.grow, { color: colors.text }]}>{locale === 'vi' ? 'Tiếng Việt' : 'English'}</Text>
            <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={21} color={selected ? colors.accent : colors.textSecondary} />
          </Pressable>;
        })}
        <Text style={[styles.note, { color: colors.textSecondary }]}>Lựa chọn được lưu trên thiết bị. Một số nội dung ứng dụng hiện vẫn hiển thị bằng tiếng Việt.</Text>
      </Card>
    </View>
    <View style={styles.group}>
      <Text style={[styles.heading, { color: colors.text }]}>Quản lý tài khoản</Text>
      <Card style={styles.card}>
        <SettingsLink title="Hồ sơ cá nhân" subtitle="Cập nhật thông tin và ảnh đại diện" icon="person-circle-outline" onPress={() => router.push('/profile')} />
        <SettingsLink title="Đổi mật khẩu" subtitle="Cập nhật thông tin đăng nhập" icon="key-outline" onPress={() => router.push('/change-password' as Href)} />
      </Card>
    </View>
  </AppScreen>;
}

function SettingsLink({ title, subtitle, icon, onPress }: { title: string; subtitle: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  const colors = useAppTheme().palette;
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.link, pressed && { backgroundColor: colors.accentSoft }]}>
    <View style={[styles.iconBox, { backgroundColor: colors.accentSoft }]}><Ionicons name={icon} size={20} color={colors.accent} /></View>
    <View style={styles.grow}><Text style={[styles.optionLabel, { color: colors.text }]}>{title}</Text><Text style={[styles.note, { color: colors.textSecondary }]}>{subtitle}</Text></View>
    <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
  </Pressable>;
}

const styles = StyleSheet.create({ group: { gap: spacing.sm, marginBottom: spacing.lg }, heading: { fontFamily: fonts.bold, fontSize: typography.body }, card: { gap: 0, padding: spacing.sm }, options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }, themeOption: { alignItems: 'center', borderWidth: 1, borderRadius: radius.md, flexDirection: 'row', flexGrow: 1, gap: spacing.sm, minHeight: 48, paddingHorizontal: spacing.md }, optionLabel: { fontFamily: fonts.semibold, fontSize: typography.label }, languageRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, minHeight: 60, paddingHorizontal: spacing.sm }, iconBox: { alignItems: 'center', justifyContent: 'center', width: 38, height: 38, borderRadius: radius.sm }, note: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 19 }, grow: { flex: 1, minWidth: 0 }, link: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, minHeight: 66, paddingHorizontal: spacing.sm }, });
