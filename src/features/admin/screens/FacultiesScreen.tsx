/* eslint-disable react-hooks/set-state-in-effect -- forms reset when opened and data loads on input change, as in the existing screens. */
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppScreen, BottomSheet, Button, Card, ChoiceSheet, Input, ListGroup, Notice, Select, StatusBadge, SwitchRow } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, IconButton, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { pageItems, useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { adminApi, type AdminUser } from '../api/adminApi';
import { facultyAdminApi, type Faculty } from '../api/systemApi';

export function FacultiesScreen() { return <RoleGate roles={['SYSTEM_ADMIN']}><Faculties /></RoleGate>; }

function Faculties() {
  const colors = useThemeColors();
  const [keyword, setKeyword] = useState('');
  const [query, setQuery] = useState('');
  const { data, error, loading, refreshing, reload, refresh } = useResource(async () => pageItems<Faculty>(await facultyAdminApi.list(query)), [query]);
  const [editing, setEditing] = useState<Faculty | 'new' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => { const timer = setTimeout(() => setQuery(keyword.trim()), 350); return () => clearTimeout(timer); }, [keyword]);

  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow="Hệ thống" title="Quản lý khoa" subtitle="Thêm khoa, bật/tắt hoạt động và chỉ định quản trị viên chuyên môn."
      right={<IconButton icon="add" tone="accent" label="Thêm khoa" onPress={() => setEditing('new')} />} />
    <Input label="Tìm khoa" placeholder="Nhập mã hoặc tên khoa" value={keyword} onChangeText={setKeyword} />
    {message && <View style={styles.gap}><Notice tone="success">{message}</Notice></View>}
    <View style={styles.list}>
      {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState title={error} onRetry={() => void reload()} />
        : data?.length ? data.map(faculty => <Card key={faculty.id} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={[styles.title, { color: colors.text }]}>{faculty.name}</Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>{faculty.code}{typeof faculty.lecturerCount === 'number' ? ` · ${faculty.lecturerCount} giảng viên` : ''}</Text>
            </View>
            <StatusBadge label={faculty.active ? 'Đang hoạt động' : 'Ngừng hoạt động'} tone={faculty.active ? 'success' : 'neutral'} />
          </View>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>Quản trị chuyên môn: <Text style={{ color: colors.text, fontFamily: fonts.semibold }}>{faculty.subjectAdmins?.length ? faculty.subjectAdmins.map(admin => admin.fullName).join(', ') : 'Chưa chỉ định'}</Text></Text>
          <Button variant="secondary" title="Chỉnh sửa" style={styles.small} onPress={() => setEditing(faculty)} />
        </Card>) : <EmptyState icon="business-outline" title="Không có khoa nào" />}
    </View>
    <FacultySheet faculty={editing} onClose={() => setEditing(null)} onSaved={async text => { setMessage(text); await refresh(); }} />
  </AppScreen>;
}

function FacultySheet({ faculty, onClose, onSaved }: { faculty: Faculty | 'new' | null; onClose: () => void; onSaved: (message: string) => Promise<void> }) {
  const colors = useThemeColors();
  const existing = faculty && faculty !== 'new' ? faculty : null;
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);
  const [adminId, setAdminId] = useState<string | null>(null);
  const [lecturers, setLecturers] = useState<AdminUser[]>([]);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!faculty) return;
    setCode(existing?.code ?? ''); setName(existing?.name ?? ''); setDescription(existing?.description ?? ''); setActive(existing?.active ?? true);
    setAdminId(existing?.subjectAdmins?.[0]?.id ?? null); setError(null);
    if (existing) adminApi.listUsers(0, 100, { status: 'ACTIVE' }).then(page => setLecturers(page.content.filter(user => user.role !== 'SYSTEM_ADMIN'))).catch(() => setLecturers([]));
  }, [faculty]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    if (!code.trim() || !name.trim()) { setError('Vui lòng nhập mã và tên khoa.'); return; }
    setBusy(true); setError(null);
    try {
      const body = { code: code.trim(), name: name.trim(), description: description.trim() || null, active };
      if (existing) {
        await facultyAdminApi.update(existing.id, body);
        if ((existing.subjectAdmins?.[0]?.id ?? null) !== adminId) await facultyAdminApi.assignSubjectAdmin(existing.id, adminId);
      } else await facultyAdminApi.create(body);
      onClose();
      await onSaved(existing ? `Đã lưu khoa ${body.name}.` : `Đã thêm khoa ${body.name}.`);
    } catch (cause) { setError(normalizeError(cause).message); }
    finally { setBusy(false); }
  }

  const admin = lecturers.find(user => user.id === adminId) ?? existing?.subjectAdmins?.find(item => item.id === adminId);
  return <>
    <BottomSheet visible={faculty !== null} title={existing ? 'Sửa khoa' : 'Thêm khoa'} onClose={busy ? () => undefined : onClose}
      footer={<><Button style={styles.flex} title="Hủy" variant="secondary" disabled={busy} onPress={onClose} /><Button style={styles.flex} title="Lưu" loading={busy} onPress={() => void save()} /></>}>
      <Input label="Mã khoa" placeholder="Ví dụ: CNTT" value={code} onChangeText={setCode} autoCapitalize="characters" maxLength={30} />
      <Input label="Tên khoa" placeholder="Ví dụ: Công nghệ thông tin" value={name} onChangeText={setName} maxLength={255} />
      <Input label="Mô tả" placeholder="Không bắt buộc" value={description} onChangeText={setDescription} multiline style={styles.multiline} />
      <ListGroup><SwitchRow first title="Đang hoạt động" description="Khoa ngừng hoạt động không hiển thị khi đăng ký." value={active} onChange={setActive} /></ListGroup>
      {existing && <>
        <Select label="Quản trị viên chuyên môn" value={admin ? `${admin.fullName} (${admin.lecturerCode})` : undefined} placeholder="Chưa chỉ định" onPress={() => setPicking(true)} />
        {adminId && <Button variant="secondary" title="Bỏ chỉ định" style={styles.small} onPress={() => setAdminId(null)} />}
        <Text style={[styles.meta, { color: colors.textSecondary }]}>Người được chọn sẽ trở thành quản trị viên chuyên môn của khoa này.</Text>
      </>}
      {error && <Notice tone="danger">{error}</Notice>}
    </BottomSheet>
    <ChoiceSheet searchable visible={picking} title="Chọn quản trị viên" selected={adminId} onClose={() => setPicking(false)} onPick={value => { setAdminId(value); setPicking(false); }}
      choices={lecturers.map(user => ({ value: user.id, label: user.fullName, description: `${user.lecturerCode}${user.facultyId ? ` · ${user.facultyId}` : ''}${user.role === 'SUBJECT_ADMIN' ? ' · đang là QTCM' : ''}` }))} emptyText="Không tải được danh sách giảng viên." />
  </>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  gap: { marginTop: spacing.md },
  list: { gap: spacing.md, marginTop: spacing.lg },
  card: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  title: { fontFamily: fonts.bold, fontSize: typography.body, lineHeight: 22 },
  meta: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18 },
  small: { minHeight: 38, paddingVertical: 4, alignSelf: 'flex-start' },
  multiline: { minHeight: 80, paddingTop: spacing.md, textAlignVertical: 'top' },
});
