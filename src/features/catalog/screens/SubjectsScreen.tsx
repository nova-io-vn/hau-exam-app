import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppScreen, ConfirmModal, Input, ListGroup, ListItem, Notice } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, IconButton, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useAuth } from '@/src/app/providers/AppProviders';
import { useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { spacing } from '@/src/theme/tokens';
import { catalogApi, type Subject } from '../api/catalogApi';
import { CatalogFormSheet } from '../components/CatalogFormSheet';
import { invalidateSubjects } from '../useCatalog';

export function SubjectsScreen() { return <RoleGate roles={['SUBJECT_ADMIN']}><Subjects /></RoleGate>; }

function Subjects() {
  const router = useRouter();
  const facultyId = useAuth().session?.facultyId ?? null;
  const { data, error, loading, refreshing, reload, refresh } = useResource(() => catalogApi.subjects());
  const [keyword, setKeyword] = useState('');
  const [editing, setEditing] = useState<Subject | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Subject | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const items = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    return [...(data ?? [])].filter(item => !query || `${item.code} ${item.name}`.toLowerCase().includes(query)).sort((a, b) => a.code.localeCompare(b.code));
  }, [data, keyword]);

  async function save(value: { code: string; name: string }) {
    const target = editing === 'new' ? null : editing;
    const body = { code: value.code, name: value.name, managingFacultyId: target?.managingFacultyId || facultyId, participatingFacultyIds: target?.participatingFacultyIds || (facultyId ? [facultyId] : []) };
    if (target) await catalogApi.updateSubject(target.id, body); else await catalogApi.createSubject(body);
    invalidateSubjects();
    setMessage({ tone: 'success', text: target ? 'Đã lưu môn học.' : 'Đã thêm môn học.' });
    await refresh();
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try { await catalogApi.deleteSubject(deleting.id); invalidateSubjects(); setMessage({ tone: 'success', text: `Đã xóa ${deleting.name}.` }); await refresh(); }
    catch (cause) { setMessage({ tone: 'danger', text: normalizeError(cause).message }); }
    finally { setBusy(false); setDeleting(null); }
  }

  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow="Cấu trúc kiến thức" title="Môn học" subtitle="Quản lý môn học, chương và chủ đề của khoa."
      right={<IconButton icon="add" tone="accent" label="Thêm môn học" onPress={() => setEditing('new')} />} />
    <Input label="Tìm môn học" placeholder="Nhập mã hoặc tên môn" value={keyword} onChangeText={setKeyword} />
    {message && <View style={styles.gap}><Notice tone={message.tone}>{message.text}</Notice></View>}
    <View style={styles.gap}>
      {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState title={error} onRetry={() => void reload()} />
        : items.length ? <ListGroup>{items.map((subject, index) => <ListItem key={subject.id} first={index === 0} icon="book-outline" title={subject.name} subtitle={subject.code}
          onPress={() => router.push({ pathname: '/knowledge/[subjectId]', params: { subjectId: subject.id } })}
          right={<View style={styles.actions}>
            <IconButton icon="create-outline" label={`Sửa ${subject.name}`} onPress={() => setEditing(subject)} />
            <IconButton icon="trash-outline" tone="danger" label={`Xóa ${subject.name}`} onPress={() => setDeleting(subject)} />
          </View>} />)}</ListGroup>
        : <EmptyState icon="book-outline" title={keyword ? 'Không tìm thấy môn học' : 'Chưa có môn học'} description={keyword ? undefined : 'Thêm môn học để bắt đầu xây dựng cấu trúc kiến thức.'} />}
    </View>
    <CatalogFormSheet visible={editing !== null} title={editing === 'new' ? 'Thêm môn học' : 'Sửa môn học'} initial={editing && editing !== 'new' ? editing : null} onClose={() => setEditing(null)} onSubmit={save} />
    <ConfirmModal visible={deleting !== null} destructive title="Xóa môn học?" description={`Môn "${deleting?.name}" sẽ bị xóa. Hệ thống từ chối nếu môn học vẫn còn chương hoặc câu hỏi.`} confirmTitle="Xóa" loading={busy} onCancel={() => setDeleting(null)} onConfirm={() => void remove()} />
  </AppScreen>;
}

const styles = StyleSheet.create({ gap: { marginTop: spacing.lg }, actions: { flexDirection: 'row', gap: spacing.sm } });
