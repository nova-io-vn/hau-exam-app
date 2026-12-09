import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppScreen, Button, Card, ChoiceSheet, ConfirmModal, InfoGrid, ListGroup, ListItem, Notice, SectionHeader, StatusBadge } from '@/src/components/ui';
import { AppHeader, ErrorState, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useAuth } from '@/src/app/providers/AppProviders';
import { pageItems, useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { formatDate, formatDateTime } from '@/src/utils/format';
import { labelFor, roleLabelFor } from '@/src/utils/labels';
import { adminApi, adminUserActions, type AdminRole, type AdminUser } from '../api/adminApi';
import { facultyAdminApi, type Faculty } from '../api/systemApi';

type Action = 'approve' | 'reject' | 'lock' | 'unlock' | 'remove';
const confirmCopy: Record<Action, { title: string; description: string; button: string; destructive?: boolean }> = {
  approve: { title: 'Phê duyệt tài khoản?', description: 'Giảng viên có thể đăng nhập ngay sau khi được duyệt.', button: 'Phê duyệt' },
  reject: { title: 'Từ chối đăng ký?', description: 'Tài khoản sẽ không thể đăng nhập.', button: 'Từ chối', destructive: true },
  lock: { title: 'Khóa tài khoản?', description: 'Người dùng bị đăng xuất và không thể đăng nhập cho đến khi được mở khóa.', button: 'Khóa', destructive: true },
  unlock: { title: 'Mở khóa tài khoản?', description: 'Người dùng có thể đăng nhập trở lại.', button: 'Mở khóa' },
  remove: { title: 'Xóa tài khoản?', description: 'Thao tác không thể hoàn tác. Hệ thống từ chối nếu tài khoản còn dữ liệu liên quan.', button: 'Xóa tài khoản', destructive: true },
};
const roles: AdminRole[] = ['USER', 'SUBJECT_ADMIN', 'SYSTEM_ADMIN'];

export function AdminUserDetailScreen() { return <RoleGate roles={['SYSTEM_ADMIN']}><AdminUserDetail /></RoleGate>; }

function AdminUserDetail() {
  const colors = useThemeColors();
  const router = useRouter();
  const me = useAuth().session?.userId;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: user, setData, error, loading, reload, refreshing, refresh } = useResource(() => adminApi.getUser(id), [id]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [action, setAction] = useState<Action | null>(null);
  const [picker, setPicker] = useState<'role' | 'faculty' | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  useEffect(() => { facultyAdminApi.list().then(page => setFaculties(pageItems<Faculty>(page))).catch(() => undefined); }, []);

  async function change(run: () => Promise<AdminUser | void>, success: string) {
    setBusy(true); setMessage(null);
    try { const updated = await run(); if (updated) setData(updated); setMessage({ tone: 'success', text: success }); return true; }
    catch (cause) { setMessage({ tone: 'danger', text: normalizeError(cause).message }); return false; }
    finally { setBusy(false); }
  }

  async function confirmAction() {
    if (!user || !action) return;
    const current = action; setAction(null);
    if (current === 'remove') { if (await change(() => adminUserActions.remove(user.id), 'Đã xóa tài khoản.')) router.back(); return; }
    await change(() => adminApi[current](user.id), { approve: 'Đã phê duyệt tài khoản.', reject: 'Đã từ chối đăng ký.', lock: 'Đã khóa tài khoản.', unlock: 'Đã mở khóa tài khoản.' }[current]);
  }

  if (loading && !user) return <AppScreen><AppHeader title="Chi tiết người dùng" /><ListSkeleton /></AppScreen>;
  if (error || !user) return <AppScreen><AppHeader title="Chi tiết người dùng" /><ErrorState title={error || 'Không tìm thấy người dùng'} onRetry={() => void reload()} /></AppScreen>;

  const self = user.id === me;
  const faculty = faculties.find(item => item.code === user.facultyId || item.id === user.facultyId);
  const initials = (user.fullName || user.lecturerCode).split(/\s+/).filter(Boolean).slice(-2).map(part => part[0]).join('').toUpperCase();
  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow="Người dùng" title={user.fullName || user.lecturerCode} subtitle={user.lecturerCode} />
    <Card style={styles.card}>
      <View style={styles.identity}>
        <View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}><Text style={[styles.initials, { color: colors.accent }]}>{initials}</Text></View>
        <View style={styles.flex}>
          <Text style={[styles.email, { color: colors.text }]}>{user.email}</Text>
          <View style={styles.chips}>
            <StatusBadge label={labelFor(user.status)} tone={user.status === 'ACTIVE' ? 'success' : user.status === 'PENDING_APPROVAL' ? 'warning' : 'danger'} />
            <StatusBadge label={roleLabelFor(user.role)} />
          </View>
        </View>
      </View>
      <InfoGrid items={[
        { label: 'Khoa', value: faculty ? faculty.name : user.facultyId || 'Chưa phân công', wide: true },
        { label: 'Điện thoại', value: user.phone },
        { label: 'Ngày sinh', value: user.dateOfBirth ? formatDate(user.dateOfBirth) : null },
        { label: 'Địa chỉ', value: user.address, wide: true },
        { label: 'Tạo lúc', value: formatDateTime(user.createdAt) },
        { label: 'Cập nhật', value: formatDateTime(user.updatedAt) },
      ]} />
    </Card>
    {message && <View style={styles.gap}><Notice tone={message.tone}>{message.text}</Notice></View>}

    {user.status === 'PENDING_APPROVAL' && <View style={styles.row}>
      <Button style={styles.flex} variant="secondary" title="Từ chối" onPress={() => setAction('reject')} />
      <Button style={styles.flex} title="Phê duyệt" onPress={() => setAction('approve')} />
    </View>}

    <SectionHeader title="Phân quyền" />
    <ListGroup>
      <ListItem first icon="shield-checkmark-outline" title="Vai trò" subtitle={roleLabelFor(user.role)} onPress={self ? undefined : () => setPicker('role')} />
      <ListItem icon="business-outline" title="Khoa" subtitle={faculty?.name || user.facultyId || 'Chưa phân công'} onPress={() => setPicker('faculty')} />
    </ListGroup>
    {self && <Text style={[styles.hint, { color: colors.textSecondary }]}>Bạn không thể tự đổi vai trò của chính mình.</Text>}

    {!self && <>
      <SectionHeader title="Tài khoản" />
      <ListGroup>
        {user.status === 'ACTIVE' && <ListItem first icon="lock-closed-outline" iconTone="warning" title="Khóa tài khoản" onPress={() => setAction('lock')} />}
        {user.status === 'LOCKED' && <ListItem first icon="lock-open-outline" iconTone="success" title="Mở khóa tài khoản" onPress={() => setAction('unlock')} />}
        <ListItem first={user.status !== 'ACTIVE' && user.status !== 'LOCKED'} icon="trash-outline" iconTone="danger" destructive title="Xóa tài khoản" onPress={() => setAction('remove')} />
      </ListGroup>
    </>}

    <ConfirmModal visible={action !== null} title={action ? confirmCopy[action].title : ''} description={action ? confirmCopy[action].description : ''} confirmTitle={action ? confirmCopy[action].button : ''} destructive={action ? confirmCopy[action].destructive : false} loading={busy} onCancel={() => setAction(null)} onConfirm={() => void confirmAction()} />
    <ChoiceSheet visible={picker === 'role'} title="Đổi vai trò" selected={user.role} onClose={() => setPicker(null)}
      choices={roles.map(role => ({ value: role, label: roleLabelFor(role), description: role === 'SUBJECT_ADMIN' ? 'Duyệt câu hỏi, quản lý ma trận và đề thi của khoa.' : role === 'SYSTEM_ADMIN' ? 'Quản lý tài khoản, khoa và cấu hình hệ thống.' : 'Soạn câu hỏi và dùng AI.' }))}
      onPick={value => { setPicker(null); if (value !== user.role) void change(() => adminUserActions.assignRole(user.id, value as AdminRole), `Đã đổi vai trò thành ${roleLabelFor(value)}.`); }} />
    <ChoiceSheet searchable visible={picker === 'faculty'} title="Đổi khoa" selected={faculty?.code ?? user.facultyId} onClose={() => setPicker(null)}
      choices={faculties.filter(item => item.active).map(item => ({ value: item.code, label: item.name, description: item.code }))}
      onPick={value => { setPicker(null); if (value !== user.facultyId) void change(() => adminUserActions.assignFaculty(user.id, value), 'Đã đổi khoa.'); }} emptyText="Không tải được danh sách khoa." />
  </AppScreen>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  card: { gap: spacing.lg },
  gap: { marginTop: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 52, height: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: fonts.bold, fontSize: 18 },
  email: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  hint: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18, marginTop: spacing.sm },
});
