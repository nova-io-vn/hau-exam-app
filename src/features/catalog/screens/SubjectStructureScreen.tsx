import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppScreen, Button, Card, ConfirmModal, Notice } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, IconButton, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { catalogApi, catalogLabel, type Chapter, type Topic } from '../api/catalogApi';
import { CatalogFormSheet, type CatalogFormValue } from '../components/CatalogFormSheet';

export function SubjectStructureScreen() { return <RoleGate roles={['SUBJECT_ADMIN']}><SubjectStructure /></RoleGate>; }

type Editing = { kind: 'chapter'; item?: Chapter } | { kind: 'topic'; chapterId: string; item?: Topic };
type Deleting = { kind: 'chapter'; item: Chapter } | { kind: 'topic'; item: Topic };

function SubjectStructure() {
  const colors = useThemeColors();
  const router = useRouter();
  const { subjectId } = useLocalSearchParams<{ subjectId: string }>();
  const { data, error, loading, refreshing, reload, refresh } = useResource(async () => {
    const [subjects, chapters] = await Promise.all([catalogApi.subjects(), catalogApi.chapters(subjectId)]);
    const sorted = [...chapters].sort((a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0) || a.code.localeCompare(b.code));
    const topics = Object.fromEntries(await Promise.all(sorted.map(async chapter => [chapter.id, await catalogApi.topics(chapter.id)] as const)));
    return { subject: subjects.find(item => item.id === subjectId) ?? null, chapters: sorted, topics: topics as Record<string, Topic[]> };
  }, [subjectId]);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  async function save(value: CatalogFormValue) {
    if (!editing) return;
    if (editing.kind === 'chapter') {
      const body = { subjectId, code: value.code, name: value.name, ordinal: value.ordinal ?? 0 };
      if (editing.item) await catalogApi.updateChapter(editing.item.id, body); else await catalogApi.createChapter(body);
    } else {
      const body = { chapterId: editing.chapterId, code: value.code, name: value.name };
      if (editing.item) await catalogApi.updateTopic(editing.item.id, body); else await catalogApi.createTopic(body);
      setOpen(current => ({ ...current, [editing.chapterId]: true }));
    }
    setMessage({ tone: 'success', text: editing.item ? 'Đã lưu thay đổi.' : editing.kind === 'chapter' ? 'Đã thêm chương.' : 'Đã thêm chủ đề.' });
    await refresh();
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      if (deleting.kind === 'chapter') await catalogApi.deleteChapter(deleting.item.id); else await catalogApi.deleteTopic(deleting.item.id);
      setMessage({ tone: 'success', text: `Đã xóa ${deleting.item.name}.` });
      await refresh();
    } catch (cause) { setMessage({ tone: 'danger', text: normalizeError(cause).message }); }
    finally { setBusy(false); setDeleting(null); }
  }

  if (loading && !data) return <AppScreen><AppHeader title="Cấu trúc môn học" /><ListSkeleton /></AppScreen>;
  if (error || !data) return <AppScreen><AppHeader title="Cấu trúc môn học" /><ErrorState title={error || 'Không tải được môn học'} onRetry={() => void reload()} /></AppScreen>;

  const topicCount = Object.values(data.topics).reduce((sum, list) => sum + list.length, 0);
  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow={data.subject?.code || 'Môn học'} title={data.subject?.name || 'Cấu trúc môn học'} subtitle={`${data.chapters.length} chương · ${topicCount} chủ đề`}
      right={<IconButton icon="add" tone="accent" label="Thêm chương" onPress={() => setEditing({ kind: 'chapter' })} />} />
    <View style={styles.actions}>
      <Button style={styles.flex} variant="secondary" title="Xem độ phủ" icon={<Ionicons name="pie-chart-outline" size={18} color={colors.text} />} onPress={() => router.push({ pathname: '/coverage', params: { subjectId } })} />
      <Button style={styles.flex} title="Thêm chương" icon={<Ionicons name="add" size={18} color={colors.onAccent} />} onPress={() => setEditing({ kind: 'chapter' })} />
    </View>
    {message && <View style={styles.gap}><Notice tone={message.tone}>{message.text}</Notice></View>}
    <View style={styles.list}>
      {data.chapters.length === 0 ? <EmptyState icon="layers-outline" title="Chưa có chương" description="Thêm chương, sau đó thêm chủ đề cho từng chương." />
        : data.chapters.map(chapter => {
          const topics = data.topics[chapter.id] ?? [];
          const expanded = open[chapter.id] ?? false;
          return <Card key={chapter.id} style={styles.chapter}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(current => ({ ...current, [chapter.id]: !expanded }))} style={styles.chapterHead}>
              <View style={[styles.order, { backgroundColor: colors.accentSoft }]}><Text style={[styles.orderText, { color: colors.accent }]}>{chapter.ordinal || '•'}</Text></View>
              <View style={styles.flex}>
                <Text style={[styles.title, { color: colors.text }]}>{catalogLabel(chapter)}</Text>
                <Text style={[styles.meta, { color: colors.textSecondary }]}>{topics.length} chủ đề</Text>
              </View>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} accessible={false} />
            </Pressable>
            {expanded && <View style={[styles.body, { borderColor: colors.borderLight }]}>
              <View style={styles.rowActions}>
                <Button title="Sửa chương" variant="secondary" style={styles.small} onPress={() => setEditing({ kind: 'chapter', item: chapter })} />
                <Button title="Xóa" variant="secondary" style={styles.small} onPress={() => setDeleting({ kind: 'chapter', item: chapter })} />
              </View>
              {topics.map(topic => <View key={topic.id} style={[styles.topic, { borderColor: colors.borderLight }]}>
                <Ionicons name="pricetag-outline" size={16} color={colors.textSecondary} accessible={false} />
                <Text style={[styles.topicText, { color: colors.text }]}>{catalogLabel(topic)}</Text>
                <IconButton icon="create-outline" label={`Sửa ${topic.name}`} onPress={() => setEditing({ kind: 'topic', chapterId: chapter.id, item: topic })} />
                <IconButton icon="trash-outline" tone="danger" label={`Xóa ${topic.name}`} onPress={() => setDeleting({ kind: 'topic', item: topic })} />
              </View>)}
              <Pressable accessibilityRole="button" onPress={() => setEditing({ kind: 'topic', chapterId: chapter.id })} style={[styles.addTopic, { borderColor: colors.border }]}>
                <Ionicons name="add" size={18} color={colors.accent} accessible={false} />
                <Text style={[styles.addText, { color: colors.accent }]}>Thêm chủ đề</Text>
              </Pressable>
            </View>}
          </Card>;
        })}
    </View>
    <CatalogFormSheet visible={editing !== null} withOrdinal={editing?.kind === 'chapter'}
      title={editing?.kind === 'topic' ? (editing.item ? 'Sửa chủ đề' : 'Thêm chủ đề') : (editing?.item ? 'Sửa chương' : 'Thêm chương')}
      description={editing?.kind === 'topic' ? data.chapters.find(item => item.id === editing.chapterId)?.name : data.subject?.name}
      initial={editing?.item ? { code: editing.item.code, name: editing.item.name, ordinal: 'ordinal' in editing.item ? editing.item.ordinal : undefined } : editing?.kind === 'chapter' ? null : null}
      onClose={() => setEditing(null)} onSubmit={save} />
    <ConfirmModal visible={deleting !== null} destructive title={deleting?.kind === 'chapter' ? 'Xóa chương?' : 'Xóa chủ đề?'} description={`"${deleting?.item.name}" sẽ bị xóa. Hệ thống từ chối nếu vẫn còn dữ liệu phụ thuộc.`} confirmTitle="Xóa" loading={busy} onCancel={() => setDeleting(null)} onConfirm={() => void remove()} />
  </AppScreen>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  gap: { marginTop: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.md },
  list: { gap: spacing.md, marginTop: spacing.lg },
  chapter: { padding: 0, overflow: 'hidden' },
  chapterHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  order: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  orderText: { fontFamily: fonts.bold, fontSize: typography.label },
  title: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  meta: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  body: { gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, padding: spacing.lg },
  rowActions: { flexDirection: 'row', gap: spacing.sm },
  small: { minHeight: 36, paddingVertical: 4, paddingHorizontal: spacing.md },
  topic: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: spacing.xs },
  topicText: { flex: 1, fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 20 },
  addTopic: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.md, minHeight: 42, marginTop: spacing.xs },
  addText: { fontFamily: fonts.semibold, fontSize: typography.label },
});
