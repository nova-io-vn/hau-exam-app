/* eslint-disable react-hooks/set-state-in-effect -- preserve existing async catalog-loading behavior. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { searchKey } from '@/src/utils/searchKey';
import { FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { labelFor } from '@/src/utils/labels';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppScreen, Button, Select, StatusBadge } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, LoadingIndicator } from '@/src/components/shared';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { createThemedStyles } from '@/src/theme/createThemedStyles';
import { previewText } from '@/src/utils/richText';
import { questionApi, type CatalogItem, type PageResult, type Question, type QuestionFilters, type QuestionStatus } from '../api/questionApi';

type FilterKey = 'subjectId' | 'chapterId' | 'topicId' | 'difficulty' | 'status' | 'source';
const fixedChoices: Record<Exclude<FilterKey, 'subjectId' | 'chapterId' | 'topicId'>, string[]> = {
  difficulty: ['EASY', 'MEDIUM', 'HARD'],
  status: ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'NEED_REVISION', 'REJECTED', 'ARCHIVED'],
  source: ['MANUAL', 'AI'],
};

const folders = [
  { title: 'Bản nháp', status: 'DRAFT', icon: 'document-outline' },
  { title: 'Chờ duyệt', status: 'PENDING_REVIEW', icon: 'time-outline' },
  { title: 'Cần chỉnh sửa', status: 'NEED_REVISION', icon: 'create-outline' },
  { title: 'Đã duyệt', status: 'APPROVED', icon: 'checkmark-circle-outline' },
  { title: 'Đã lưu trữ', status: 'ARCHIVED', icon: 'archive-outline' },
] as const;

export function QuestionsScreen({ mode = 'mine' }: { mode?: 'mine' | 'bank' }) {
  const styles = useStyles();
 
  const router = useRouter();
  const palette = useThemeColors();
  const [results, setResults] = useState<PageResult<Question>>();
  const [browsing, setBrowsing] = useState(false);
  const [subjects, setSubjects] = useState<CatalogItem[]>([]);
  const [chapters, setChapters] = useState<CatalogItem[]>([]);
  const [topics, setTopics] = useState<CatalogItem[]>([]);
  const [filters, setFilters] = useState<QuestionFilters>({});
  const [draftFilters, setDraftFilters] = useState<QuestionFilters>({});
  const [keyword, setKeyword] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const load = useCallback(async (next: QuestionFilters = filters, isRefresh = false) => {
    const requestId = ++latestRequest.current;
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const page = await questionApi.search(next);
      if (requestId !== latestRequest.current) return;
      setResults(current => !isRefresh && (next.page ?? 0) > 0 && current
        ? { ...page, items: [...current.items, ...page.items] }
        : page);
    }
    catch (cause) { if (requestId === latestRequest.current) setError(normalizeError(cause).message); }
    finally { if (requestId === latestRequest.current) { setLoading(false); setRefreshing(false); } }
  }, [filters]);

  useFocusEffect(useCallback(() => { if (browsing) void load(); }, [browsing, load]));
  useEffect(() => { void questionApi.subjects().then(setSubjects).catch(() => undefined); }, []);
  useEffect(() => { if (draftFilters.subjectId) void questionApi.chapters(draftFilters.subjectId).then(setChapters).catch(() => setChapters([])); else setChapters([]); }, [draftFilters.subjectId]);
  useEffect(() => { if (draftFilters.chapterId) void questionApi.topics(draftFilters.chapterId).then(setTopics).catch(() => setTopics([])); else setTopics([]); }, [draftFilters.chapterId]);

  const subjectName = useMemo(() => new Map(subjects.map(item => [item.id, item.name])), [subjects]);
  const items = results?.items ?? [];
  function openResults(next: QuestionFilters) {
    latestRequest.current++;
    setError(null);
    setResults(undefined);
    setLoading(true);
    setFilters({ ...next, page: 0 });
    setBrowsing(true);
    setFilterOpen(false);
  }
  function openFolder(status?: QuestionStatus) {
    setKeyword('');
    openResults({ status });
  }
  function clearFilters() {
    latestRequest.current++;
    setKeyword('');
    setFilterOpen(false);
    setBrowsing(false);
    setFilters({});
    setResults(undefined);
    setError(null);
  }
  function search() { openResults({ ...filters, keyword: keyword.trim() || undefined }); }

  return <>
    <AppScreen>
      <AppHeader title={mode === 'bank' ? 'Ngân hàng câu hỏi' : 'Câu hỏi của tôi'} subtitle={mode === 'bank' ? 'Toàn bộ câu hỏi thuộc khoa' : undefined} />
      <View style={styles.toolbar}>
        <View style={styles.toolbarActions}>
          <View style={[styles.search, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Ionicons name="search" size={19} color={palette.textSecondary} accessible={false} />
            <TextInput accessibilityLabel="Tìm câu hỏi" value={keyword} onChangeText={setKeyword}
              placeholder="Tìm theo nội dung" placeholderTextColor={palette.textSecondary} returnKeyType="search"
              onSubmitEditing={search} style={[styles.searchInput, { color: palette.text }]} />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Bộ lọc câu hỏi"
            onPress={() => { setDraftFilters(filters); setFilterOpen(true); }}
            style={[styles.filterButton, { borderColor: palette.border, backgroundColor: palette.surface }]}>
            <Ionicons name="options-outline" size={22} color={palette.accent} />
          </Pressable>
        </View>
      </View>
      {!browsing ? (
        <ScrollView contentContainerStyle={styles.folders}>
          {mode === 'mine' && <Button title="Tạo câu hỏi" icon={<Ionicons name="add" size={22} color={palette.onAccent} />} onPress={() => router.push('/question/create')} />}
          <Text accessibilityRole="header" style={[styles.folderHeading, { color: palette.text }]}>Duyệt theo trạng thái</Text>
          <View style={[styles.folderList, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            {folders.map(item => (
              <Pressable key={item.status} accessibilityRole="button" onPress={() => openFolder(item.status)}
                style={({ pressed }) => [styles.folder, { borderColor: palette.borderLight, backgroundColor: pressed ? palette.accentSoft : palette.surface }]}>
                <Ionicons name={item.icon} size={21} color={palette.accent} />
                <Text style={[styles.folderLabel, { color: palette.text }]}>{item.title}</Text>
                <Ionicons name="chevron-forward" size={17} color={palette.textSecondary} />
              </Pressable>
            ))}
          </View>
          <Button title="Xem tất cả câu hỏi" variant="secondary" onPress={() => openFolder()} />
        </ScrollView>
      ) : <>
        <View style={styles.resultsHeader}>
          <Pressable accessibilityRole="button" onPress={clearFilters} style={styles.back}>
            <Ionicons name="chevron-back" size={20} color={palette.accent} />
            <Text style={[styles.link, { color: palette.accent }]}>Nhóm câu hỏi</Text>
          </Pressable>
          <Text numberOfLines={2} style={[styles.resultCount, { color: palette.textSecondary }]}>
            {filters.status ? labelFor(filters.status) : 'Kết quả'}{results ? ` · ${results.totalElements.toLocaleString('vi-VN')}` : ''}
          </Text>
        </View>
        {error ? <ErrorState title={error} onRetry={() => void load(filters)} /> : loading && !results ? (
          <LoadingIndicator label="Đang tải câu hỏi" />
        ) : (
          <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={items.length ? styles.list : styles.emptyList}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(filters, true)} tintColor={palette.accent} />}
            renderItem={({ item }) => <QuestionCard question={item} subject={subjectName.get(item.subjectId)}
              onPress={() => router.push({ pathname: '/question/[id]', params: { id: item.id } })} />}
            ListEmptyComponent={<EmptyState title="Không có câu hỏi phù hợp" />}
            ListFooterComponent={results && results.page + 1 < results.totalPages
              ? <Button title="Xem thêm" variant="secondary" loading={loading} onPress={() => void load({ ...filters, page: results.page + 1 })} />
              : null} />
        )}
      </>}
    </AppScreen>
    <FilterSheet visible={filterOpen} filters={draftFilters} subjects={subjects} chapters={chapters} topics={topics} onChange={setDraftFilters} onApply={() => openResults({ ...draftFilters, keyword: keyword.trim() || undefined })} onClear={clearFilters} onClose={() => setFilterOpen(false)} />
  </>;
}

function QuestionCard({ question, subject, onPress }: { question: Question; subject?: string; onPress: () => void }) {
  const styles = useStyles();
 
  const palette = useThemeColors();
  const tone = question.status === 'APPROVED' ? 'success' : question.status === 'REJECTED' ? 'danger'
    : question.status === 'DRAFT' || question.status === 'ARCHIVED' ? 'neutral' : 'warning';
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, {
    borderColor: palette.border, backgroundColor: pressed ? palette.accentSoft : palette.surface,
  }]}>
    <View style={styles.rowBody}>
      {subject && <Text numberOfLines={1} style={[styles.meta, { color: palette.textSecondary }]}>{subject}</Text>}
      <Text numberOfLines={2} style={[styles.content, { color: palette.text }]}>{previewText(question.content)}</Text>
      <StatusBadge label={question.status} tone={tone} />
    </View>
    <Ionicons name="chevron-forward" size={18} color={palette.textSecondary} />
  </Pressable>;
}

function FilterSheet({ visible, filters, subjects, chapters, topics, onChange, onApply, onClear, onClose }: { visible: boolean; filters: QuestionFilters; subjects: CatalogItem[]; chapters: CatalogItem[]; topics: CatalogItem[]; onChange: (filters: QuestionFilters) => void; onApply: () => void; onClear: () => void; onClose: () => void }) {
  const styles = useStyles();
 
  const [query, setQuery] = useState("");
  const [picker, setPicker] = useState<{ key: FilterKey; title: string; items: { value: string; label: string; code?: string }[] } | null>(null);
  const catalog = (key: 'subjectId' | 'chapterId' | 'topicId', title: string, items: CatalogItem[]) => { setQuery(""); setPicker({ key, title, items: items.map(item => ({ value: item.id, label: item.name, code: item.code })) }); };
  const fixed = (key: Exclude<FilterKey, 'subjectId' | 'chapterId' | 'topicId'>, title: string) => { setQuery(""); setPicker({ key, title, items: fixedChoices[key].map(value => ({ value, label: labelFor(value) })) }); };
  const matches = picker?.items.filter(item => searchKey(item.label + ' ' + (item.code ?? '')).includes(searchKey(query))) ?? [];
  function choose(value?: string) { if (!picker) return; const next: QuestionFilters = { ...filters, [picker.key]: value }; if (picker.key === 'subjectId') { next.chapterId = undefined; next.topicId = undefined; } if (picker.key === 'chapterId') next.topicId = undefined; onChange(next); setPicker(null); }
  function close() {
    setPicker(null);
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={picker ? () => setPicker(null) : close}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Đóng bộ lọc" />
        <View style={styles.sheet}>
          <Text accessibilityRole="header" style={styles.sheetTitle}>{picker?.title ?? 'Bộ lọc câu hỏi'}</Text>
          {picker ? (
            <>
              <TextInput placeholder="Tìm kiếm…" accessibilityLabel="Tìm kiếm" autoCorrect={false} value={query} onChangeText={setQuery} style={[styles.choiceText, { minHeight: 44, paddingHorizontal: 12, borderWidth: 1, borderRadius: 10, borderColor: styles.choiceText.color }]} />
              <ScrollView keyboardShouldPersistTaps="handled">
                <Pressable accessibilityRole="button" onPress={() => choose()} style={styles.choice}>
                  <Text style={styles.choiceText}>Tất cả</Text>
                </Pressable>
                {!matches.length && <Text style={styles.choiceText}>Không có kết quả phù hợp.</Text>}
                {matches.map(item => (
                  <Pressable accessibilityRole="button" key={item.value} onPress={() => choose(item.value)} style={styles.choice}>
                    <Text style={styles.choiceText}>{item.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Button title="Quay lại bộ lọc" variant="secondary" onPress={() => setPicker(null)} />
            </>
          ) : (
            <>
              <ScrollView contentContainerStyle={styles.filterFields}>
                <Select label="Môn học" value={subjects.find(item => item.id === filters.subjectId)?.name} onPress={() => catalog('subjectId', 'Môn học', subjects)} />
                <Select label="Chương" value={chapters.find(item => item.id === filters.chapterId)?.name} onPress={() => catalog('chapterId', 'Chương', chapters)} />
                <Select label="Chủ đề" value={topics.find(item => item.id === filters.topicId)?.name} onPress={() => catalog('topicId', 'Chủ đề', topics)} />
                <Select label="Độ khó" value={filters.difficulty ? labelFor(filters.difficulty) : undefined} onPress={() => fixed('difficulty', 'Độ khó')} />
                <Select label="Trạng thái" value={filters.status ? labelFor(filters.status) : undefined} onPress={() => fixed('status', 'Trạng thái')} />
                <Select label="Nguồn" value={filters.source ? labelFor(filters.source) : undefined} onPress={() => fixed('source', 'Nguồn')} />
              </ScrollView>
              <View style={styles.sheetActions}>
                <Button title="Xóa lọc" variant="secondary" onPress={onClear} />
                <Button title="Áp dụng" onPress={onApply} />
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const useStyles = createThemedStyles(colors => StyleSheet.create({
  toolbar: { marginBottom: spacing.md },
  toolbarActions: { flexDirection: 'row', gap: spacing.sm },
  search: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md },
  searchInput: { flex: 1, minWidth: 0, fontFamily: fonts.regular, fontSize: typography.label, paddingVertical: spacing.sm },
  filterButton: { minWidth: 48, minHeight: 48, borderWidth: 1, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center' },
  folders: { gap: spacing.md, paddingBottom: spacing.lg },
  folderHeading: { fontFamily: fonts.bold, fontSize: typography.label, lineHeight: 22, marginTop: spacing.xs },
  folderList: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  folder: { flexDirection: 'row', alignItems: 'center', minHeight: 48, padding: spacing.md, gap: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  folderLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 22 },
  resultsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginBottom: spacing.xs },
  back: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center', minHeight: 44 },
  link: { fontFamily: fonts.semibold, fontSize: typography.caption },
  resultCount: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.regular, fontSize: typography.caption },
  list: { paddingBottom: spacing.md, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md },
  rowBody: { flex: 1, minWidth: 0, gap: spacing.xs },
  emptyList: { flexGrow: 1 },
  content: { fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 22 },
  meta: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.25)' },
  sheet: { maxHeight: '85%', gap: spacing.md, backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.xl },
  filterFields: { gap: spacing.md },
  sheetTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: typography.heading },
  sheetActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  choice: { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: spacing.md },
  choiceText: { color: colors.text, fontFamily: fonts.regular, fontSize: typography.body },
}));
