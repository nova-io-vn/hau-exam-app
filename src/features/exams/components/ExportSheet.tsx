/* eslint-disable react-hooks/set-state-in-effect -- forms reset when opened and data loads on input change, as in the existing screens. */
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BottomSheet, Button, Input, Notice, SegmentedControl } from '@/src/components/ui';
import { useAuth } from '@/src/app/providers/AppProviders';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { versionCode, type ExportType, type GeneratedExam } from '../api/examApi';
import { downloadExamExport, loadSigner, saveSigner, SIGNER_LIMITS } from '../model/pdfExport';

/** Collects the dean's title/name, version and file type, then downloads and shares the file. */
export function ExportSheet({ exam, visible, initialVersion, onClose, onDone }: { exam: GeneratedExam; visible: boolean; initialVersion?: number | 'all'; onClose: () => void; onDone: (message: string) => void }) {
  const colors = useThemeColors();
  const facultyId = useAuth().session?.facultyId;
  const codes = [...new Set(exam.versions.map(versionCode))].sort((a, b) => a - b);
  const [version, setVersion] = useState<number | 'all'>(initialVersion ?? codes[0] ?? 'all');
  const [type, setType] = useState<ExportType>('STUDENT_EXAM');
  const [title, setTitle] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    setVersion(initialVersion ?? codes[0] ?? 'all');
    void loadSigner(facultyId).then(signer => { setTitle(signer.title); setName(signer.name); });
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit() {
    setBusy(true); setError(null);
    try {
      const signer = { title, name };
      await saveSigner(facultyId, signer);
      const result = await downloadExamExport({ examId: exam.id, examCode: exam.examCode, version, type, signer });
      onDone(result.shared ? `Đã tạo ${result.fileName}.` : `Đã tải ${result.fileName}.`);
      onClose();
    } catch (cause) { setError(normalizeError(cause).message); }
    finally { setBusy(false); }
  }

  const versionOptions: { value: string; label: string }[] = [...codes.map(code => ({ value: String(code), label: `Mã ${code}` })), ...(codes.length > 1 ? [{ value: 'all', label: 'Tất cả' }] : [])];
  return <BottomSheet visible={visible} title="Xuất PDF" description="Đề được dựng theo mẫu của Trường Đại học Kiến trúc Hà Nội." onClose={busy ? () => undefined : onClose}
    footer={<><Button style={styles.flex} title="Hủy" variant="secondary" disabled={busy} onPress={onClose} /><Button style={styles.flex} title={version === 'all' ? 'Tải tệp ZIP' : 'Tải PDF'} loading={busy} onPress={() => void submit()} /></>}>
    <Text style={[styles.label, { color: colors.text }]}>Loại tệp</Text>
    <SegmentedControl value={type} onChange={setType} options={[{ value: 'STUDENT_EXAM', label: 'Đề cho sinh viên' }, { value: 'ANSWER_KEY', label: 'Kèm đáp án' }]} />
    <Text style={[styles.label, { color: colors.text }]}>Mã đề</Text>
    {versionOptions.length <= 4
      ? <SegmentedControl value={String(version)} onChange={value => setVersion(value === 'all' ? 'all' : Number(value))} options={versionOptions} />
      : <View style={styles.wrap}>{versionOptions.map(option => <Button key={option.value} title={option.label} variant={String(version) === option.value ? 'primary' : 'secondary'} style={styles.chip} onPress={() => setVersion(option.value === 'all' ? 'all' : Number(option.value))} />)}</View>}
    {version === 'all' && <Text style={[styles.hint, { color: colors.textSecondary }]}>Mỗi mã đề là một tệp PDF, gộp trong một tệp ZIP.</Text>}
    <Text style={[styles.label, { color: colors.text, marginTop: spacing.sm }]}>Người ký (Trưởng khoa)</Text>
    <Input label="Học vị" placeholder="Ví dụ: TS." value={title} maxLength={SIGNER_LIMITS.title} onChangeText={setTitle} autoCapitalize="none" />
    <Input label="Họ và tên" placeholder="Để trống sẽ in dòng chấm để ký tay" value={name} maxLength={SIGNER_LIMITS.name} onChangeText={setName} autoCapitalize="words" />
    {error && <Notice tone="danger" title="Không thể xuất PDF">{error}</Notice>}
  </BottomSheet>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  label: { fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 21 },
  hint: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 38, paddingHorizontal: spacing.md },
});
