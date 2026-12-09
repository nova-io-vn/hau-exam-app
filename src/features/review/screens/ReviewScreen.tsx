import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppScreen, Card, StatusBadge } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, LoadingIndicator } from '@/src/components/shared';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { questionApi, type Question } from '@/src/features/questions/api/questionApi';
import { previewText } from '@/src/utils/richText';

export function ReviewScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const [items, setItems] = useState<Question[]>();
  const [subjects, setSubjects] = useState<Map<string, string>>(new Map());
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    setError('');
    try {
      const page = await questionApi.search({ status: 'PENDING_REVIEW', page: 0, size: 20 });
      setItems(page.items);
    } catch (cause) {
      const issue = normalizeError(cause);
      setError(issue.kind === 'FORBIDDEN' ? 'Bạn không có quyền xem hàng đợi này.' : issue.message);
    } finally {
      if (refresh) setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));
  useEffect(() => {
    let active = true;
    void questionApi.subjects().then(list => {
      if (active) setSubjects(new Map(list.map(item => [item.id, item.name])));
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  return (
    <AppScreen>
      <AppHeader title="Câu hỏi chờ duyệt" />
      {!!error ? <ErrorState title={error} onRetry={() => void load()} />
        : !items ? <LoadingIndicator label="Đang tải hàng đợi" />
        : <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={items.length ? styles.list : styles.emptyList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={colors.accent} />}
          renderItem={({ item }) => {
            const subject = subjects.get(item.subjectId);
            return (
              <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/review/[id]', params: { id: item.id } })}>
                <Card style={styles.card}>
                  <View style={styles.copy}>
                    {subject && <Text numberOfLines={1} style={[styles.meta, { color: colors.textSecondary }]}>{subject}</Text>}
                    <Text numberOfLines={2} style={[styles.preview, { color: colors.text }]}>{previewText(item.content)}</Text>
                    <View style={styles.badges}><StatusBadge label={item.difficulty} /><StatusBadge label={item.source} /></View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.accent} />
                </Card>
              </Pressable>
            );
          }}
          ListEmptyComponent={<EmptyState title="Hàng đợi đang trống" description="Chưa có câu hỏi cần duyệt trong khoa của bạn." />} />}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm, paddingBottom: spacing.md },
  emptyList: { flexGrow: 1 },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs },
  preview: { fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 22 },
  meta: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
