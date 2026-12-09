import { useCallback, useState, type PropsWithChildren } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppScreen, Card } from '@/src/components/ui';
import { ErrorState, ListSkeleton } from '@/src/components/shared';
import type { MobileRole } from '@/src/app/navigation/roleNavigation';
import { useAuth } from '@/src/app/providers/AppProviders';
import { questionApi, type QuestionStatistics } from '@/src/features/questions/api/questionApi';
import { adminApi } from '@/src/features/admin/api/adminApi';
import { formatAcademicName } from '@/src/features/profile/utils/academicName';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { useAppTheme } from '@/src/theme/ThemePreferenceProvider';
import { roleLabelFor } from '@/src/utils/labels';

type IconName = keyof typeof Ionicons.glyphMap;
type Shortcut = { title: string; icon: IconName; path: Href };
type Metric = readonly [label: string, count: number];

const shortcuts: Record<MobileRole, Shortcut[]> = {
  USER: [
    { title: 'Công việc', icon: 'clipboard-outline', path: '/assignments' },
    { title: 'Tạo câu hỏi', icon: 'create-outline', path: '/question/create' },
    { title: 'Tạo bằng AI', icon: 'sparkles-outline', path: '/ai' },
    { title: 'Tài liệu AI', icon: 'folder-open-outline', path: '/(tabs)/documents' },
  ],
  SUBJECT_ADMIN: [
    { title: 'Chờ duyệt', icon: 'checkmark-done-outline', path: '/(tabs)/questions' },
    { title: 'Đề thi', icon: 'document-text-outline', path: '/exams' },
    { title: 'Ngân hàng câu hỏi', icon: 'library-outline', path: '/question-bank' as Href },
    { title: 'Môn học', icon: 'book-outline', path: '/subjects' },
  ],
  SYSTEM_ADMIN: [
    { title: 'Giảng viên', icon: 'people-outline', path: '/admin/users' },
    { title: 'Chờ duyệt tài khoản', icon: 'person-add-outline', path: '/admin/approvals' },
    { title: 'Quản lý khoa', icon: 'business-outline', path: '/admin/faculties' },
    { title: 'Tác vụ AI', icon: 'pulse-outline', path: '/admin/ai-jobs' as Href },
  ],
};

const homeDate = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function greetingFor(hour: number) {
  if (hour >= 5 && hour < 11) return 'Chào buổi sáng';
  if (hour >= 11 && hour < 13) return 'Chào buổi trưa';
  if (hour >= 13 && hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export function HomeScreen() {
  const role = useAuth().session?.role ?? 'USER';
  return role === 'SYSTEM_ADMIN' ? <SystemAdminHome /> : <AcademicHome key={role} role={role} />;
}

function HomeFrame({ role, refreshing, refresh, children }: PropsWithChildren<{
  role: MobileRole;
  refreshing: boolean;
  refresh: () => void;
}>) {
  const router = useRouter();
  const colors = useThemeColors();
  const theme = useAppTheme();
  const { session } = useAuth();
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(useCallback(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []));
  const date = homeDate.format(now);
  const displayName = session?.fullName?.trim() ? formatAcademicName(session) : '';
  return (
    <AppScreen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} />}>
        <View style={styles.hero}>
          <View style={styles.brandRow}>
            <View style={styles.brand}>
              <Image source={require('@/assets/images/icon.png')} style={styles.logo} accessible={false} />
              <Text style={[styles.wordmark, { color: colors.text }]}>HAU EXAM</Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable accessibilityRole="button" accessibilityLabel={theme.resolved === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
                style={({ pressed }) => [styles.headerAction, { backgroundColor: pressed ? colors.muted : colors.surface }]}
                onPress={() => theme.setPreference(theme.resolved === 'dark' ? 'light' : 'dark')}>
                <Ionicons name={theme.resolved === 'dark' ? 'sunny-outline' : 'moon-outline'} size={21} color={colors.text} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Hồ sơ cá nhân"
                style={({ pressed }) => [styles.headerAction, styles.profileAction, { backgroundColor: pressed ? colors.muted : colors.surface }]}
                onPress={() => router.push('/profile')}>
                {session?.avatar || session?.avatarUrl
                  ? <Image source={{ uri: session.avatar || session.avatarUrl || undefined }} style={styles.headerAvatar} contentFit="cover" />
                  : <Ionicons name="person-outline" size={21} color={colors.text} />}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tin nhắn"
                style={({ pressed }) => [styles.headerAction, { backgroundColor: pressed ? colors.muted : colors.surface }]}
                onPress={() => router.push('/(tabs)/messages')}>
                <Ionicons name="chatbubble-ellipses-outline" size={21} color={colors.text} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thông báo"
                style={({ pressed }) => [styles.headerAction, { backgroundColor: pressed ? colors.muted : colors.surface }]}
                onPress={() => router.push('/(tabs)/notifications')}>
                <Ionicons name="notifications-outline" size={22} color={colors.text} />
              </Pressable>
            </View>
          </View>
          <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>{date.charAt(0).toLocaleUpperCase('vi-VN') + date.slice(1)}</Text>
          <Text accessibilityRole="header" style={[styles.greeting, { color: colors.text }]}>
            {greetingFor(now.getHours())}{displayName ? `, ${displayName}` : ''}
          </Text>
          <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>{roleLabelFor(role)}</Text>
        </View>

        {children}

        <View style={styles.section}>
          <SectionTitle title="Truy cập nhanh" />
          <View style={styles.grid}>
            {shortcuts[role].map((item, index) => (
              <Pressable key={item.title} accessibilityRole="button" onPress={() => router.navigate(item.path)}
                style={({ pressed }) => [styles.shortcut, { backgroundColor: pressed ? colors.accentSoft : colors.surface, borderColor: colors.border }]}>
                <View style={[styles.shortcutIcon, { backgroundColor: [colors.accentSoft, colors.successSoft, colors.warningSoft, colors.infoSoft][index] }]}>
                  <Ionicons name={item.icon} size={21} color={[colors.accent, colors.success, colors.warning, colors.info][index]} accessible={false} />
                </View>
                <Text style={[styles.shortcutLabel, { color: colors.text }]}>{item.title}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel="Mở trợ lý Kute" onPress={() => router.push('/system-help')}
          style={({ pressed }) => [styles.kute, { backgroundColor: pressed ? colors.muted : colors.accentSoft }]}>
          <Image source={require('@/assets/images/kute-assistant.svg')} style={styles.kuteImage} contentFit="contain" accessible={false} />
          <View style={styles.flex}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Trợ lý Kute</Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>Hỏi cách sử dụng HAU EXAM</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.accent} accessible={false} />
        </Pressable>

      </ScrollView>
    </AppScreen>
  );
}

function SystemAdminHome() {
  const [metrics, setMetrics] = useState<Metric[]>();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    setError('');
    try {
      const [lecturers, admins, pending] = await Promise.all([
        adminApi.listUsers(0, 1, { role: 'USER', status: 'ACTIVE' }),
        adminApi.listUsers(0, 1, { role: 'SUBJECT_ADMIN', status: 'ACTIVE' }),
        adminApi.listUsers(0, 1, { status: 'PENDING_APPROVAL' }),
      ]);
      setMetrics([['Giảng viên', lecturers.totalElements], ['Quản trị chuyên môn', admins.totalElements], ['Chờ duyệt', pending.totalElements]]);
    } catch (cause) { setError(normalizeError(cause).message); }
    finally { if (manual) setRefreshing(false); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <HomeFrame role="SYSTEM_ADMIN" refreshing={refreshing} refresh={() => void load(true)}>
      {!!error && <ErrorState title={error} onRetry={() => void load()} />}
      {!metrics && !error && <ListSkeleton count={1} />}
      {metrics && <Metrics title="Tài khoản" items={metrics} />}
    </HomeFrame>
  );
}

function AcademicHome({ role }: { role: 'SUBJECT_ADMIN' | 'USER' }) {
  const [summary, setSummary] = useState<QuestionStatistics>();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    setError('');
    try {
      setSummary(await questionApi.statistics());
    } catch (cause) { setError(normalizeError(cause).message); }
    finally { if (manual) setRefreshing(false); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <HomeFrame role={role} refreshing={refreshing} refresh={() => void load(true)}>
      {!!error && <ErrorState title={error} onRetry={() => void load()} />}
      {!summary && !error && <ListSkeleton count={1} />}
      {summary && <Metrics title="Tiến độ câu hỏi" items={[
        ['Tổng số', summary.total], ['Đã duyệt', summary.approved],
        ['Chờ duyệt', summary.pendingReview], ['Cần sửa', summary.needRevision],
      ]} />}
    </HomeFrame>
  );
}

function SectionTitle({ title }: { title: string }) {
  const colors = useThemeColors();
  return (
    <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
  );
}

function Metrics({ title, items }: { title: string; items: Metric[] }) {
  const colors = useThemeColors();
  const markers = [
    { icon: 'stats-chart-outline', background: colors.infoSoft, ink: colors.info },
    { icon: 'checkmark-done-outline', background: colors.successSoft, ink: colors.success },
    { icon: 'time-outline', background: colors.warningSoft, ink: colors.warning },
    { icon: 'create-outline', background: colors.accentSoft, ink: colors.accent },
  ] as const;
  return (
    <View style={styles.section}>
      <SectionTitle title={title} />
      <View style={styles.metrics}>
        {items.map(([label, value], index) => {
          const marker = markers[index];
          return (
            <Card key={label} style={styles.metric}>
              <View style={styles.metricHeading}>
                {marker && <View style={[styles.metricIcon, { backgroundColor: marker.background }]}>
                  <Ionicons name={marker.icon} size={16} color={marker.ink} accessible={false} />
                </View>}
                <Text style={[styles.body, styles.metricLabel, { color: colors.textSecondary }]}>{label}</Text>
              </View>
              <Text style={[styles.value, { color: colors.text }]}>{value.toLocaleString('vi-VN')}</Text>
            </Card>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.xl },
  flex: { flex: 1, minWidth: 0 },
  hero: { paddingTop: spacing.sm, paddingBottom: spacing.sm, gap: spacing.xs },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerActions: { flexDirection: 'row', gap: spacing.sm },
  logo: { width: 32, height: 32, borderRadius: radius.sm },
  wordmark: { fontFamily: fonts.bold, fontSize: typography.label, lineHeight: 22 },
  headerAction: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  profileAction: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: '#D5DBE1' },
  headerAvatar: { width: 44, height: 44, borderRadius: radius.pill },
  greeting: { fontFamily: fonts.bold, fontSize: typography.title, letterSpacing: -0.9, lineHeight: 37 },
  heroSubtitle: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 22, opacity: 0.9 },
  section: { gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.bold, fontSize: typography.body, lineHeight: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  shortcut: { width: '48.5%', minHeight: 77, flexDirection: 'row', alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, gap: spacing.sm, padding: spacing.md },
  shortcutIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  shortcutLabel: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 21 },
  kute: { minHeight: 76, borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md },
  kuteImage: { width: 44, height: 44 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm },
  metric: { flexGrow: 1, flexBasis: '46%', minWidth: 0, minHeight: 102, gap: spacing.sm },
  metricHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 28 },
  metricIcon: { width: 28, height: 28, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  metricLabel: { flexShrink: 1, fontFamily: fonts.semibold },
  value: { fontFamily: fonts.bold, fontSize: typography.heading, lineHeight: 32, fontVariant: ['tabular-nums'] },
  body: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 19 },
});
