import { useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AppScreen, BottomSheet, Button, Card, ConfirmModal, Input, Notice, StatusBadge } from '@/src/components/ui';
import { AppHeader, EmptyState, ErrorState, IconButton, ListSkeleton } from '@/src/components/shared';
import { RoleGate } from '@/src/app/navigation/RoleGate';
import { useResource } from '@/src/hooks/useResource';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { formatBytes, formatDateTime } from '@/src/utils/format';
import { kuteAdminApi, type KuteDocument } from '../api/systemApi';

export function KuteDocumentsScreen() { return <RoleGate roles={['SYSTEM_ADMIN']}><KuteDocuments /></RoleGate>; }

const EXTENSIONS = ['txt', 'md', 'pdf', 'docx', 'xlsx', 'pptx', 'doc', 'xls', 'ppt'];
const MAX_BYTES = 10 * 1024 * 1024;
const statusText: Record<string, string> = { READY: 'Sẵn sàng', PROCESSING: 'Đang xử lý', PENDING: 'Đang chờ', FAILED: 'Lỗi xử lý' };

function KuteDocuments() {
  const colors = useThemeColors();
  const { data, error, loading, refreshing, reload, refresh } = useResource(() => kuteAdminApi.list());
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<KuteDocument | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  async function run(key: string, action: () => Promise<unknown>, success: string) {
    setBusy(key); setMessage(null);
    try { await action(); setMessage({ tone: 'success', text: success }); await refresh(); }
    catch (cause) { setMessage({ tone: 'danger', text: normalizeError(cause).message }); }
    finally { setBusy(null); }
  }

  return <AppScreen scroll refreshing={refreshing} onRefresh={refresh}>
    <AppHeader eyebrow="Trợ lý Kute" title="Tài liệu hướng dẫn" subtitle="Quy chế và hướng dẫn mà Kute dùng để trả lời câu hỏi về hệ thống."
      right={<IconButton icon="cloud-upload-outline" tone="accent" label="Tải tài liệu lên" onPress={() => setUploading(true)} />} />
    {message && <Notice tone={message.tone}>{message.text}</Notice>}
    <View style={styles.list}>
      {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState title={error} onRetry={() => void reload()} />
        : data?.length ? data.map(doc => <Card key={doc.id} style={styles.card}>
          <View style={styles.row}>
            <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}><Ionicons name="document-text-outline" size={20} color={colors.accent} accessible={false} /></View>
            <View style={styles.flex}>
              <Text style={[styles.title, { color: colors.text }]}>{doc.title}</Text>
              <Text numberOfLines={1} style={[styles.meta, { color: colors.textSecondary }]}>{doc.originalFileName} · {formatBytes(doc.fileSize)}</Text>
            </View>
            <Switch accessibilityLabel={`Kute dùng ${doc.title}`} value={doc.enabled} disabled={busy !== null} onValueChange={value => void run(`toggle-${doc.id}`, () => kuteAdminApi.setEnabled(doc.id, value), value ? 'Đã bật tài liệu.' : 'Đã tắt tài liệu.')} trackColor={{ true: colors.accent, false: colors.border }} thumbColor={colors.white} />
          </View>
          <View style={styles.chips}>
            <StatusBadge label={statusText[doc.status] ?? doc.status} tone={doc.status === 'READY' ? 'success' : doc.status === 'FAILED' ? 'danger' : 'warning'} />
            <StatusBadge label={`${doc.chunkCount} đoạn`} />
            <Text style={[styles.meta, { color: colors.textSecondary }]}>{formatDateTime(doc.createdAt)}</Text>
          </View>
          {doc.processingError && <Notice tone="danger">{doc.processingError}</Notice>}
          <View style={styles.row}>
            <Button style={styles.flex} variant="secondary" title="Xử lý lại" loading={busy === `re-${doc.id}`} onPress={() => void run(`re-${doc.id}`, () => kuteAdminApi.reprocess(doc.id), 'Đã gửi yêu cầu xử lý lại.')} />
            <Button style={styles.flex} variant="secondary" title="Xóa" onPress={() => setDeleting(doc)} />
          </View>
        </Card>) : <EmptyState icon="library-outline" title="Chưa có tài liệu" description="Tải lên quy chế hoặc hướng dẫn để Kute trả lời chính xác hơn." />}
    </View>
    <UploadSheet visible={uploading} onClose={() => setUploading(false)} onUploaded={async text => { setMessage({ tone: 'success', text }); await refresh(); }} />
    <ConfirmModal visible={deleting !== null} destructive title="Xóa tài liệu?" description={`Kute sẽ không còn dùng "${deleting?.title}".`} confirmTitle="Xóa" loading={busy === 'delete'} onCancel={() => setDeleting(null)} onConfirm={() => { const doc = deleting; setDeleting(null); if (doc) void run('delete', () => kuteAdminApi.remove(doc.id), `Đã xóa ${doc.title}.`); }} />
  </AppScreen>;
}

function UploadSheet({ visible, onClose, onUploaded }: { visible: boolean; onClose: () => void; onUploaded: (message: string) => Promise<void> }) {
  const colors = useThemeColors();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick() {
    const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!EXTENSIONS.includes(asset.name.split('.').pop()?.toLowerCase() ?? '')) { setError('Chỉ hỗ trợ TXT, MD, PDF và tệp Office (DOC/DOCX, XLS/XLSX, PPT/PPTX).'); return; }
    if (asset.size && asset.size > MAX_BYTES) { setError('Tệp phải nhỏ hơn hoặc bằng 10 MB.'); return; }
    setFile(asset); setError(null);
    if (!title.trim()) setTitle(asset.name.replace(/\.[^.]+$/, ''));
  }

  async function upload() {
    if (!title.trim() || !file) { setError('Vui lòng chọn tệp và nhập tên tài liệu.'); return; }
    setBusy(true); setError(null);
    try {
      const doc = await kuteAdminApi.upload({ title: title.trim(), description, file: { uri: file.uri, name: file.name, mimeType: file.mimeType || 'application/octet-stream', webFile: file.file } });
      setTitle(''); setDescription(''); setFile(null); onClose();
      await onUploaded(`Đã nạp "${doc.title}" (${doc.chunkCount} đoạn).`);
    } catch (cause) { setError(normalizeError(cause).message); }
    finally { setBusy(false); }
  }

  return <BottomSheet visible={visible} title="Tải tài liệu cho Kute" description="PDF, Word, Excel, PowerPoint, TXT hoặc Markdown, tối đa 10 MB." onClose={busy ? () => undefined : onClose}
    footer={<><Button style={styles.flex} variant="secondary" title="Hủy" disabled={busy} onPress={onClose} /><Button style={styles.flex} title="Tải lên và xử lý" loading={busy} onPress={() => void upload()} /></>}>
    <Pressable accessibilityRole="button" onPress={() => void pick()} style={[styles.drop, { borderColor: colors.border, backgroundColor: colors.muted }]}>
      <Ionicons name={file ? 'document-attach-outline' : 'cloud-upload-outline'} size={26} color={colors.accent} accessible={false} />
      <Text style={[styles.title, { color: colors.text }]}>{file ? file.name : 'Chọn tệp'}</Text>
      <Text style={[styles.meta, { color: colors.textSecondary }]}>{file ? formatBytes(file.size) : 'Chạm để chọn tài liệu'}</Text>
    </Pressable>
    <Input label="Tên tài liệu" value={title} onChangeText={setTitle} maxLength={200} />
    <Input label="Mô tả" placeholder="Không bắt buộc" value={description} onChangeText={setDescription} multiline style={styles.multiline} />
    {error && <Notice tone="danger">{error}</Notice>}
  </BottomSheet>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  list: { gap: spacing.md, marginTop: spacing.lg },
  card: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21 },
  meta: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  drop: { alignItems: 'center', gap: spacing.xs, borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.lg, padding: spacing.xl },
  multiline: { minHeight: 80, paddingTop: spacing.md, textAlignVertical: 'top' },
});
