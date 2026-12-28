/* eslint-disable react-hooks/set-state-in-effect -- initial screen load is an intentional async resource subscription. */
import { useCallback, useEffect, useRef, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { API_BASE_URL } from '@/src/config/env';
import { api, getAccessToken } from '@/src/services/api';
import { Alert, Modal, ScrollView, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, Card, StatusBadge } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, LoadingIndicator } from '@/src/components/shared';
import { aiApi, type DocumentItem } from '@/src/features/ai/api/aiApi';
import { normalizeError } from '@/src/services/api/errors';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { spacing, typography } from '@/src/theme/tokens';

const MAX_DOCUMENT_BYTES = 30 * 1024 * 1024;
const FILE_TYPES = ['text/plain', 'text/markdown', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'];
const extensionIcon = (name: string) => name.toLowerCase().endsWith('.pdf') ? 'PDF' : name.toLowerCase().endsWith('.docx') ? 'DOCX' : name.toLowerCase().endsWith('.xlsx') ? 'XLSX' : name.toLowerCase().endsWith('.pptx') ? 'PPTX' : name.toLowerCase().endsWith('.md') ? 'MD' : 'TXT';

export function DocumentsScreen() {
  const colors = useThemeColors();
  const [items, setItems] = useState<DocumentItem[]>([]); const [loading, setLoading] = useState(true); const [refreshing, setRefreshing] = useState(false); const [uploading, setUploading] = useState(false); const [error, setError] = useState<string | null>(null);
  const load = useCallback(async (refresh = false) => { if (refresh) setRefreshing(true); else setLoading(true); setError(null); try { setItems((await aiApi.documents()).items); } catch (cause) { setError(normalizeError(cause).message); } finally { setLoading(false); setRefreshing(false); } }, []);
  useEffect(() => { void load(); }, [load]);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  async function preview(item: DocumentItem) {
    setOpening(item.id);
    setError(null);
    try {
      const path = '/api/v1/documents/' + item.id;
      await api.get<DocumentItem>(path);
      const token = getAccessToken();
      const response = await fetch(API_BASE_URL + path + '/preview', {
        credentials: 'include', headers: token ? { Authorization: 'Bearer ' + token } : {},
      });
      if (!response.ok) throw new Error();
      const type = response.headers.get('content-type') || '';
      if (type.startsWith('application/pdf')) {
        if (!(await Sharing.isAvailableAsync())) throw new Error();
        const file = new File(Paths.cache, item.id + '.pdf');
        file.write(new Uint8Array(await response.arrayBuffer()));
        await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', dialogTitle: 'Mở tài liệu PDF' });
      } else if (type.startsWith('text/plain')) {
        setPreviewText((await response.text()) || 'Không có văn bản để xem.');
      } else throw new Error();
    } catch {
      setError('Không mở được tài liệu. Hãy thử lại hoặc xem trên web.');
    } finally { setOpening(null); }
  }
  function remove(item: DocumentItem) {
    Alert.alert("Xóa tài liệu?", item.originalName + " sẽ bị gỡ khỏi thư viện và các cuộc trò chuyện. Kết quả đã tạo vẫn được giữ.", [
      { text:"Hủy", style:"cancel" },
      { text:"Xóa", style:"destructive", onPress:async () => {
        setOpening(item.id);
        try { await api.delete<void>("/api/v1/documents/"+item.id); await load(true); }
        catch (reason) { setError(normalizeError(reason).message); }
        finally { setOpening(null); }
      }}
    ]);
  }
  const uploadLock = useRef(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [uploadSummary, setUploadSummary] = useState('');
  async function upload() {
    if (uploadLock.current) return;
    uploadLock.current = true;
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: FILE_TYPES, copyToCacheDirectory: true, multiple: true,
      });
      if (picked.canceled) return;
      setUploading(true);
      setError(null);
      setUploadSummary('');
      const failures: string[] = [];
      let saved = 0;
      for (const [index, file] of picked.assets.entries()) {
        setUploadProgress(`Đang tải ${index + 1}/${picked.assets.length} · ${file.name}`);
        try {
          if (file.size === 0) throw new Error('Tệp không có nội dung.');
          if ((file.size ?? 0) > MAX_DOCUMENT_BYTES) throw new Error('Tài liệu tối đa 30 MB.');
          await aiApi.uploadDocument({ uri: file.uri, name: file.name, mimeType: file.mimeType || 'application/octet-stream', file: file.file });
          saved++;
        } catch (cause) {
          failures.push(`${file.name}: ${cause instanceof Error ? cause.message : normalizeError(cause).message}`);
        }
      }
      if (saved) {
        await load(true);
        setUploadSummary(`Đã tải lên ${saved}/${picked.assets.length} tài liệu.`);
      }
      if (failures.length) setError(failures.join(' · '));
    } catch (cause) {
      setError(normalizeError(cause).message);
    } finally {
      uploadLock.current = false;
      setUploading(false);
      setUploadProgress('');
    }
  }
  if (loading) return <AppScreen><AppHeader title="Tài liệu" subtitle="Tài liệu cho HAU EXAM AI" /><LoadingIndicator label="Đang tải tài liệu" /></AppScreen>;
  return <AppScreen>
    <AppHeader title="Thư viện học liệu" subtitle="Tài liệu phục vụ tạo câu hỏi và khai thác bằng AI" />
    <Pressable accessibilityRole="button" accessibilityLabel="Chọn tài liệu để tải lên" onPress={() => void upload()} disabled={uploading} style={({ pressed }) => [styles.uploadCard, { backgroundColor: pressed ? colors.accentSoft : colors.surface, borderColor: colors.border }]}>
      <View style={[styles.uploadIcon, { backgroundColor: colors.accentSoft }]}><Ionicons name="cloud-upload-outline" size={28} color={colors.accent} /></View>
      <Text style={[styles.uploadTitle, { color: colors.text }]}>{uploading ? uploadProgress : 'Thêm tài liệu vào thư viện'}</Text>
      <Text style={[styles.uploadHelp, { color: colors.textSecondary }]}>PDF · DOCX · XLSX · PPTX · TXT · Markdown</Text>
      <View style={[styles.uploadButton, { backgroundColor: colors.accent }]}><Ionicons name="add" size={18} color="#fff"/><Text style={styles.uploadButtonText}>{uploading ? 'Đang xử lý' : 'Chọn tệp từ thiết bị'}</Text></View>
      <Text style={[styles.uploadFootnote, { color: colors.textSecondary }]}>Có thể chọn nhiều tệp, tối đa 30 MB mỗi tệp.</Text>
    </Pressable>
    {uploadSummary ? <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>{uploadSummary}</Text> : null}
    {error && <ErrorState title={error} onRetry={() => void load()} />}
    <View style={styles.libraryHeading}><Text style={[styles.libraryTitle, { color: colors.text }]}>Tài liệu của tôi</Text><Text style={[styles.count, { color: colors.textSecondary }]}>{items.length}</Text></View>
    <Modal visible={previewText !== null} onRequestClose={() => setPreviewText(null)} presentationStyle="pageSheet">
      <AppScreen>
        <Pressable onPress={() => setPreviewText(null)}><Text style={{color: colors.accent, padding: 16}}>Đóng bản xem trước</Text></Pressable>
        <ScrollView><Text selectable style={{color: colors.text, padding: 16}}>{previewText}</Text></ScrollView>
      </AppScreen>
    </Modal>
    <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={items.length ? styles.list : styles.empty} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={colors.accent} />} renderItem={({ item }) => <View><Pressable accessibilityRole="button" disabled={!!opening} onPress={() => void preview(item)}><Card style={styles.documentCard}><View style={styles.row}><View style={[styles.fileIcon, { backgroundColor: colors.accentSoft }]}><Text style={[styles.fileIconText, { color: colors.accent }]}>{extensionIcon(item.originalName)}</Text></View><View style={styles.copy}><Text numberOfLines={2} style={[styles.name, { color: colors.text }]}>{item.originalName}</Text><Text style={[styles.meta, { color: colors.textSecondary }]}>{item.contentType} · {(item.size / 1024).toFixed(1)} KB</Text></View><StatusBadge label={opening === item.id ? "Đang mở…" : "Xem trước"} tone="success" /></View></Card></Pressable><Pressable disabled={!!opening} accessibilityRole="button" onPress={()=>remove(item)}><Text style={{padding:12,textAlign:"right",color:colors.accent}}>Xóa tài liệu</Text></Pressable></View>} ListEmptyComponent={<EmptyState title="Chưa có tài liệu" description="Tải học liệu lên để dùng làm ngữ cảnh cho AI." />} />
  </AppScreen>;
}
const styles = StyleSheet.create({ uploadCard: { alignItems: 'center', borderRadius: 24, borderStyle: 'dashed', borderWidth: 1, gap: spacing.sm, marginBottom: spacing.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.xl }, uploadIcon: { alignItems: 'center', borderRadius: 20, height: 58, justifyContent: 'center', width: 58 }, uploadTitle: { fontSize: typography.body, fontWeight: '700', textAlign: 'center' }, uploadHelp: { fontSize: typography.caption, textAlign: 'center' }, uploadButton: { alignItems: 'center', borderRadius: 22, flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs, minHeight: 42, paddingHorizontal: spacing.lg }, uploadButtonText: { color: '#fff', fontSize: typography.label, fontWeight: '700' }, uploadFootnote: { fontSize: 11, lineHeight: 16, textAlign: 'center' }, libraryHeading: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm }, libraryTitle: { flex: 1, fontSize: typography.body, fontWeight: '700' }, count: { fontSize: typography.caption, fontVariant: ['tabular-nums'] }, list: { gap: spacing.md, paddingTop: spacing.sm, paddingBottom: 110 }, empty: { flexGrow: 1, paddingTop: spacing.xl }, documentCard: { borderRadius: 18 }, row: { alignItems: 'center', flexDirection: 'row', gap: spacing.md }, fileIcon: { alignItems: 'center', borderRadius: 13, height: 48, justifyContent: 'center', width: 54 }, fileIconText: { fontSize: 11, fontWeight: '800' }, copy: { flex: 1, minWidth: 0 }, name: { fontSize: typography.label, fontWeight: '700' }, meta: { fontSize: typography.caption, marginTop: spacing.xs } });
