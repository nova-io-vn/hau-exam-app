import { StyleSheet, Text } from 'react-native';
import { fonts, typography } from '@/src/theme/tokens';
import { Button } from './Button';
import { BottomSheet } from './Sheet';
import { useThemeColors } from '@/src/theme/useThemeColors';

export function ConfirmModal({ visible, title, description, onCancel, onConfirm, confirmTitle = 'Xác nhận', destructive, loading }: { visible: boolean; title: string; description?: string; onCancel: () => void; onConfirm: () => void; confirmTitle?: string; destructive?: boolean; loading?: boolean }) {
  const colors = useThemeColors();
  return <BottomSheet visible={visible} title={title} onClose={onCancel} footer={<><Button style={styles.flex} title="Hủy" variant="secondary" onPress={onCancel} /><Button style={styles.flex} title={confirmTitle} variant={destructive ? 'destructive' : 'primary'} loading={loading} onPress={onConfirm} /></>}>
    {description ? <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text> : null}
  </BottomSheet>;
}
const styles = StyleSheet.create({ flex: { flex: 1 }, description: { fontFamily: fonts.regular, fontSize: typography.body, lineHeight: 24 } });
