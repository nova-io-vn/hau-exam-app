/* eslint-disable react-hooks/set-state-in-effect -- forms reset when opened and data loads on input change, as in the existing screens. */
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { BottomSheet, Button, Input, Notice, Stepper } from '@/src/components/ui';
import { normalizeError } from '@/src/services/api/errors';

export type CatalogFormValue = { code: string; name: string; ordinal?: number };

/** Create/edit form for a subject, chapter or topic (code + name, optional order). */
export function CatalogFormSheet({ visible, title, description, initial, withOrdinal, onClose, onSubmit }: { visible: boolean; title: string; description?: string; initial?: CatalogFormValue | null; withOrdinal?: boolean; onClose: () => void; onSubmit: (value: CatalogFormValue) => Promise<unknown> }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [ordinal, setOrdinal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!visible) return;
    setCode(initial?.code ?? ''); setName(initial?.name ?? ''); setOrdinal(initial?.ordinal ?? 0); setError(null);
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit() {
    if (!code.trim() || !name.trim()) { setError('Vui lòng nhập mã và tên.'); return; }
    setBusy(true); setError(null);
    try { await onSubmit({ code: code.trim(), name: name.trim(), ordinal }); onClose(); }
    catch (cause) { setError(normalizeError(cause).message); }
    finally { setBusy(false); }
  }

  return <BottomSheet visible={visible} title={title} description={description} onClose={busy ? () => undefined : onClose}
    footer={<><Button style={styles.flex} title="Hủy" variant="secondary" disabled={busy} onPress={onClose} /><Button style={styles.flex} title={initial ? 'Lưu' : 'Thêm'} loading={busy} onPress={() => void submit()} /></>}>
    <Input label="Mã" placeholder="Ví dụ: C1" value={code} onChangeText={setCode} maxLength={50} autoCapitalize="characters" />
    <Input label="Tên" placeholder="Nhập tên" value={name} onChangeText={setName} maxLength={255} />
    {withOrdinal && <Stepper label="Thứ tự hiển thị" value={ordinal} onChange={setOrdinal} min={0} max={999} />}
    {error && <Notice tone="danger">{error}</Notice>}
  </BottomSheet>;
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
