import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/src/components/shared';
import { AppScreen, Card } from '@/src/components/ui';
import { useAuth } from '@/src/app/providers/AppProviders';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { roleLabelFor } from '@/src/utils/labels';
import type { MobileRole } from '@/src/app/navigation/roleNavigation';

type Item = { title: string; subtitle?: string; icon: keyof typeof Ionicons.glyphMap; path: Href };
const common: Item[] = [
  { title: 'Thông báo', icon: 'notifications-outline', path: '/(tabs)/notifications' },
  { title: 'Trợ lý Kute', subtitle: 'Hỏi cách sử dụng HAU EXAM', icon: 'sparkles-outline', path: '/system-help' },
];
const account: Item[] = [
  { title: 'Hồ sơ cá nhân', subtitle: 'Thông tin và ảnh đại diện', icon: 'person-circle-outline', path: '/profile' },
  { title: 'Cài đặt tài khoản', subtitle: 'Giao diện, ngôn ngữ và bảo mật', icon: 'options-outline', path: '/settings' as Href },
  { title: 'Cài đặt thông báo', subtitle: 'Bật/tắt email, Telegram và loại thông báo', icon: 'notifications-outline', path: '/telegram' as Href },
  { title: 'Đổi mật khẩu', subtitle: 'Cập nhật thông tin đăng nhập', icon: 'key-outline', path: '/change-password' as Href },
  { title: 'Đăng xuất', icon: 'log-out-outline', path: '/logout' },
];
const tools: Record<MobileRole, Item[]> = {
  USER: [
    { title: 'Công việc được giao', subtitle: 'Chỉ tiêu soạn câu hỏi từ khoa', icon: 'clipboard-outline', path: '/assignments' },
    { title: 'Tạo câu hỏi bằng AI', subtitle: 'Sinh câu hỏi từ học liệu', icon: 'sparkles-outline', path: '/(tabs)/ai' },
    { title: 'Thư viện học liệu', subtitle: 'Quản lý tài liệu đã tải lên', icon: 'folder-open-outline', path: '/(tabs)/documents' },
  ],
  SUBJECT_ADMIN: [
    { title: 'Ma trận và đề thi', subtitle: 'Lập ma trận, sinh mã đề, xuất PDF', icon: 'document-text-outline', path: '/exams' },
    { title: 'Ngân hàng câu hỏi', subtitle: 'Toàn bộ câu hỏi của khoa', icon: 'library-outline', path: '/question-bank' as Href },
    { title: 'Môn học và cấu trúc', subtitle: 'Chương, chủ đề của từng môn', icon: 'book-outline', path: '/subjects' },
    { title: 'Độ phủ kiến thức', subtitle: 'Đơn vị kiến thức còn thiếu câu hỏi', icon: 'pie-chart-outline', path: '/coverage' as Href },
  ],
  SYSTEM_ADMIN: [
    { title: 'Tài khoản chờ duyệt', icon: 'person-add-outline', path: '/admin/approvals' },
    { title: 'Giảng viên', subtitle: 'Vai trò, khoa và trạng thái tài khoản', icon: 'people-outline', path: '/admin/users' },
    { title: 'Quản lý khoa', subtitle: 'Khoa và quản trị viên chuyên môn', icon: 'business-outline', path: '/admin/faculties' },
    { title: 'Yêu cầu liên hệ', icon: 'mail-unread-outline', path: '/admin/contact' },
    { title: 'Tác vụ AI', subtitle: 'Theo dõi, hủy hoặc chạy lại', icon: 'pulse-outline', path: '/admin/ai-jobs' as Href },
    { title: 'Tài liệu cho Kute', subtitle: 'Quy chế và hướng dẫn hệ thống', icon: 'library-outline', path: '/admin/kute' as Href },
    { title: 'Cài đặt email', icon: 'mail-outline', path: '/admin/email-settings' },
  ],
};

export default function MoreScreen() {
  const router = useRouter();
  const role = (useAuth().session?.role ?? 'USER') as MobileRole;
  const colors = useThemeColors();
  const sections = [
    { title: 'Thông báo và trợ lý', items: common },
    { title: 'Công cụ theo vai trò', items: tools[role] },
    { title: 'Tài khoản', items: account },
  ];
  return <AppScreen scroll>
    <AppHeader title="Tài khoản" subtitle={roleLabelFor(role)} />
    <View style={styles.sections}>{sections.map(group => <View key={group.title} style={styles.section}>
      <Text accessibilityRole="header" style={[styles.groupTitle, { color: colors.text }]}>{group.title}</Text>
      <Card style={styles.list}>{group.items.map((item, index) => <Pressable key={item.title} accessibilityRole="button" onPress={() => router.push(item.path)} style={({ pressed }) => [styles.item, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }, pressed && { backgroundColor: colors.accentSoft }]}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}><Ionicons name={item.icon} size={20} color={colors.accent} accessible={false}/></View>
        <View style={styles.copy}><Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>{item.subtitle && <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{item.subtitle}</Text>}</View>
        <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} accessible={false}/>
      </Pressable>)}</Card>
    </View>)}</View>
  </AppScreen>;
}

const styles = StyleSheet.create({ sections: { gap: spacing.xl, paddingBottom: spacing.lg }, section: { gap: spacing.sm }, groupTitle: { fontFamily: fonts.bold, fontSize: typography.label, lineHeight: 22 }, list: { padding: 0, overflow: 'hidden' }, item: { minHeight: 64, alignItems: 'center', flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }, icon: { width: 38, height: 38, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' }, copy: { flex: 1, minWidth: 0, gap: 3 }, title: { fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 21 }, subtitle: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18 } });
