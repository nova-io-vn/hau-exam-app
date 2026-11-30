import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppScreen, Card } from '@/src/components/ui';
import { AppHeader } from '@/src/components/shared';
import { useAuth } from '@/src/app/providers/AppProviders';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { roleLabelFor } from '@/src/utils/labels';
import type { MobileRole } from '@/src/app/navigation/roleNavigation';

type Item = { title: string; subtitle?: string; icon: keyof typeof Ionicons.glyphMap; path: Href };

const updates: Item[] = [
  { title: 'Thông báo', icon: 'notifications-outline', path: '/(tabs)/notifications' },
  { title: 'Trợ lý Kute', subtitle: 'Hỏi đáp cách sử dụng HAU EXAM', icon: 'chatbubble-ellipses-outline', path: '/system-help' },
];

const account: Item[] = [
  {title:'Hồ sơ',icon:'person-outline',path:'/profile'},
  {title:'Giao diện',icon:'contrast-outline',path:'/appearance'},
  {title:'Trợ giúp',icon:'help-circle-outline',path:'/help'},
  {title:'Đăng xuất',icon:'log-out-outline',path:'/logout'},
];
const itemsByRole:Record<MobileRole,Item[]>={
  USER:[
    {title:'Công việc được giao',icon:'clipboard-outline',path:'/assignments'},
    {title:'Tạo câu hỏi bằng AI',icon:'sparkles-outline',path:'/(tabs)/ai'},
    {title:'Tài liệu AI',subtitle:'Quản lý học liệu đã tải lên',icon:'folder-open-outline',path:'/(tabs)/documents'},
  ],
  SUBJECT_ADMIN:[
    {title:'Ma trận và đề thi',icon:'grid-outline',path:'/exams'},
  ],
  SYSTEM_ADMIN:[
    {title:'Tài khoản chờ duyệt',icon:'checkmark-done-outline',path:'/admin/approvals'},
    {title:'Cài đặt email',icon:'mail-outline',path:'/admin/email-settings'},
  ],
};

export default function MoreScreen() {
  const router = useRouter();
  const role = useAuth().session?.role ?? 'USER';
  const colors = useThemeColors();
  const groups = [
    { title: 'Thông báo và trợ lý', items: updates },
    { title: 'Nghiệp vụ', items: itemsByRole[role] },
    { title: 'Tài khoản và hỗ trợ', items: account },
  ];

  return (
    <AppScreen scroll>
      <AppHeader title="Thêm" subtitle={roleLabelFor(role)} />
      <View style={styles.sections}>
        {groups.map(group => (
          <View key={group.title} style={styles.section}>
            <Text accessibilityRole="header" style={[styles.groupTitle, { color: colors.text }]}>{group.title}</Text>
            <Card style={styles.list}>
              {group.items.map((item, index) => (
                <Pressable
                  key={item.title}
                  accessibilityRole="button"
                  onPress={() => router.push(item.path)}
                  style={({ pressed }) => [
                    styles.item,
                    index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
                    pressed && { backgroundColor: colors.accentSoft },
                  ]}>
                  <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
                    <Ionicons name={item.icon} size={20} color={colors.accent} accessible={false} />
                  </View>
                  <View style={styles.copy}>
                    <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
                    {item.subtitle && <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{item.subtitle}</Text>}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} accessible={false} />
                </Pressable>
              ))}
            </Card>
          </View>
        ))}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  sections: { gap: spacing.xl, paddingBottom: spacing.lg },
  section: { gap: spacing.sm },
  groupTitle: { fontFamily: fonts.bold, fontSize: typography.label, lineHeight: 22 },
  list: { padding: 0, overflow: 'hidden' },
  item: { minHeight: 52, alignItems: 'center', flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  icon: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs },
  title: { fontFamily: fonts.semibold, fontSize: typography.body, lineHeight: 24 },
  subtitle: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 22 },
});
