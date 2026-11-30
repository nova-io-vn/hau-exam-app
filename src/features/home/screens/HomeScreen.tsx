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
    { title: 'Ma trận và đề', icon: 'layers-outline', path: '/exams' },
    { title: 'Tin nhắn', icon: 'chatbubbles-outline', path: '/(tabs)/messages' },
    { title: 'Thông báo', icon: 'notifications-outline', path: '/(tabs)/notifications' },
  ],
  SYSTEM_ADMIN: [
    { title: 'Giảng viên', icon: 'people-outline', path: '/admin/users' },
    { title: 'Chờ duyệt tài khoản', icon: 'person-add-outline', path: '/admin/approvals' },
    { title: 'Cài đặt email', icon: 'mail-outline', path: '/admin/email-settings' },
    { title: 'Thông báo', icon: 'notifications-outline', path: '/(tabs)/notifications' },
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
        <View style={[styles.hero, { backgroundColor: colors.accent }]}>
          <View style={styles.brandRow}>
            <View style={styles.brand}>
              <Image source={require('@/assets/images/icon.png')} style={styles.logo} accessible={false} />
              <Text style={[styles.wordmark, { color: colors.onAccent }]}>HAU EXAM</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Thông báo"
              style={({ pressed }) => [styles.headerAction, { backgroundColor: pressed ? colors.muted : colors.surface }]}
              onPress={() => router.push('/(tabs)/notifications')}>
              <Ionicons name="notifications-outline" size={22} color={colors.accent} />
            </Pressable>
          </View>
          <Text style={[styles.heroSubtitle, { color: colors.onAccent }]}>{date.charAt(0).toLocaleUpperCase('vi-VN') + date.slice(1)}</Text>
          <Text accessibilityRole="header" style={[styles.greeting, { color: colors.onAccent }]}>
            {greetingFor(now.getHours())}{displayName ? `, ${displayName}` : ''}
          </Text>
          <Text style={[styles.heroSubtitle, { color: colors.onAccent }]}>{roleLabelFor(role)}</Text>
        </View>

        <View style={styles.section}>
          <SectionTitle title="Truy cập nhanh" />
          <View style={styles.grid}>
            {shortcuts[role].map(item => (
              <Pressable key={item.title} accessibilityRole="button" onPress={() => router.navigate(item.path)}
                style={({ pressed }) => [styles.shortcut, { backgroundColor: pressed ? colors.accentSoft : colors.surface, borderColor: colors.border }]}>
                <View style={[styles.shortcutIcon, { backgroundColor: colors.accentSoft }]}>
                  <Ionicons name={item.icon} size={22} color={colors.accent} accessible={false} />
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

        {children}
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
  return (
    <View style={styles.section}>
      <SectionTitle title={title} />
      <Card style={styles.metrics}>
        {items.map(([label, value]) => (
          <View key={label} style={styles.metric}>
            <Text style={[styles.value, { color: colors.text }]}>{value.toLocaleString('vi-VN')}</Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>{label}</Text>
          </View>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl, paddingBottom: spacing.xl },
  flex: { flex: 1, minWidth: 0 },
  hero: { borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logo: { width: 32, height: 32, borderRadius: radius.sm },
  wordmark: { fontFamily: fonts.bold, fontSize: typography.label, lineHeight: 22 },
  headerAction: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  greeting: { fontFamily: fonts.bold, fontSize: typography.heading, lineHeight: 32 },
  heroSubtitle: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 22, opacity: 0.9 },
  section: { gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.bold, fontSize: typography.body, lineHeight: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  shortcut: { width: '48.5%', minHeight: 58, flexDirection: 'row', alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, gap: spacing.sm, padding: spacing.sm },
  shortcutIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  shortcutLabel: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 21 },
  kute: { minHeight: 76, borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md },
  kuteImage: { width: 44, height: 44 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm },
  metric: { flex: 1, minWidth: 62, gap: spacing.xs },
  value: { fontFamily: fonts.bold, fontSize: typography.heading, lineHeight: 32, fontVariant: ['tabular-nums'] },
  body: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 19 },
});
