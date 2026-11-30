import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { AppHeader, ErrorState, LoadingIndicator } from '@/src/components/shared';
import { AppScreen, Button, Card } from '@/src/components/ui';
import { api } from '@/src/services/api';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { adminApi } from '../api/adminApi';

type Metric = { label: string; value: number | null };
type AiSettings = { provider: string; model: string; persona: string; personaInstructions: string | null };
type ProviderOption = { provider: string; models: string[] };
const aiEndpoint = '/api/v1/admin/ai-settings';
const providerNames: Record<string, string> = { GEMINI: 'Google Gemini', OPENAI: 'OpenAI', MISTRAL: 'Mistral AI' };

export function SystemScreen() {
  return <RoleGate roles={['SYSTEM_ADMIN']}><SystemContent /></RoleGate>;
}

function SystemContent() {
  const router = useRouter();
  const colors = useThemeColors();
  const [metrics, setMetrics] = useState<Metric[]>();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    const results = await Promise.allSettled([
      adminApi.listUsers(0, 1, { role: 'USER', status: 'ACTIVE' }).then(page => page.totalElements),
      adminApi.listUsers(0, 1, { status: 'PENDING_APPROVAL' }).then(page => page.totalElements),
      api.get<{ count: number }>('/api/v1/presence/online-count').then(data => data.count),
      api.get<{ totalElements: number }>('/api/v1/admin/ai/jobs?page=0&size=1').then(page => page.totalElements),
    ]);
    const labels = ['Giảng viên hoạt động', 'Tài khoản chờ duyệt', 'Đang trực tuyến', 'Tác vụ AI'];
    setMetrics(results.map((result, index) => ({
      label: labels[index],
      value: result.status === 'fulfilled' && Number.isFinite(result.value) ? result.value : null,
    })));
    setRefreshing(false);
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  return (
    <AppScreen scroll>
      <AppHeader title="Hệ thống" />
      <View style={styles.sections}>
        <Card style={styles.panel}>
          <View style={styles.headingRow}>
            <Text accessibilityRole="header" style={[styles.title, styles.grow, { color: colors.text }]}>Số liệu vận hành</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Cập nhật số liệu" accessibilityState={{ disabled: refreshing }}
              disabled={refreshing} onPress={() => void refresh()} style={styles.refresh}>
              <Ionicons name="refresh" size={22} color={refreshing ? colors.textSecondary : colors.accent} />
            </Pressable>
          </View>
          {metrics ? <View style={styles.metricGrid}>
            {metrics.map(item => <View key={item.label} style={[styles.metric, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.value, { color: colors.text }]}>{item.value?.toLocaleString('vi-VN') ?? '—'}</Text>
              <Text style={[styles.body, { color: colors.textSecondary }]}>{item.label}</Text>
            </View>)}
          </View> : <LoadingIndicator label="Đang tải số liệu" />}
          {metrics?.some(item => item.value === null) && <Text style={[styles.body, { color: colors.textSecondary }]}>Một số số liệu chưa tải được. Nhấn cập nhật để thử lại.</Text>}
        </Card>

        <Card style={styles.panel}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Email hệ thống</Text>
          <Button title="Mở cài đặt email" variant="secondary" onPress={() => router.push('/admin/email-settings')} />
        </Card>
        <AiModelCard />
      </View>
    </AppScreen>
  );
}

function AiModelCard() {
  const colors = useThemeColors();
  const [data, setData] = useState<{ settings: AiSettings; models: string[] }>();
  const [selected, setSelected] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setError('');
    try {
      const [settings, options] = await Promise.all([
        api.get<AiSettings>(aiEndpoint),
        api.get<ProviderOption[]>(aiEndpoint + '/options'),
      ]);
      setData({ settings, models: options.find(option => option.provider === settings.provider)?.models ?? [] });
    } catch (cause) { setError(normalizeError(cause).message); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function save() {
    if (!data?.models.includes(selected) || saving || selected === data.settings.model) return;
    const { provider, persona, personaInstructions } = data.settings;
    setSaving(true);
    setError('');
    try {
      const settings = await api.put<AiSettings>(aiEndpoint, { provider, model: selected, persona, personaInstructions });
      setData({ ...data, settings });
      setEditing(false);
      setSaved(true);
    } catch (cause) { setError(normalizeError(cause).message); }
    finally { setSaving(false); }
  }

  return (
    <Card style={styles.panel}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Mô hình AI</Text>
      {!!error && <ErrorState title={error} onRetry={data ? undefined : () => void load()} />}
      {!data && !error && <LoadingIndicator label="Đang tải cấu hình AI" />}
      {data && <>
        <Text style={[styles.body, { color: colors.textSecondary }]}>{providerNames[data.settings.provider] ?? data.settings.provider}</Text>
        <Text selectable style={[styles.title, { color: colors.text }]}>{data.settings.model}</Text>
        {editing ? <>
          {data.models.map(model => <Pressable key={model} accessibilityRole="radio" accessibilityState={{ checked: selected === model }}
            disabled={saving} onPress={() => setSelected(model)} style={[styles.option, { borderColor: colors.border, backgroundColor: selected === model ? colors.accentSoft : colors.surface }]}>
            <Ionicons name={selected === model ? 'radio-button-on' : 'radio-button-off'} size={20} color={colors.accent} />
            <Text style={[styles.body, styles.grow, { color: colors.text }]}>{model}</Text>
          </Pressable>)}
          <View style={styles.actions}>
            <Button title="Hủy" variant="secondary" disabled={saving} onPress={() => { setEditing(false); setError(''); }} />
            <Button title="Lưu mô hình" loading={saving} disabled={saving || selected === data.settings.model} onPress={() => void save()} />
          </View>
        </> : data.models.length > 0 && <Button title="Đổi mô hình" variant="secondary" onPress={() => {
          setSelected(data.settings.model); setEditing(true); setSaved(false); setError('');
        }} />}
        {saved && <Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.success }]}>Đã lưu mô hình.</Text>}
      </>}
    </Card>
  );
}

const styles = StyleSheet.create({
  sections: { gap: spacing.md, paddingBottom: spacing.lg },
  panel: { gap: spacing.sm },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1, minWidth: 0 },
  refresh: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: typography.body, lineHeight: 24 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm },
  metric: { width: '48%', borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  value: { fontFamily: fonts.bold, fontSize: typography.heading, lineHeight: 30 },
  body: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 21 },
  option: { minHeight: 48, flexDirection: 'row', gap: spacing.sm, alignItems: 'center', borderWidth: 1, borderRadius: radius.md, padding: spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: spacing.sm },
});
