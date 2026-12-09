import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthLayout } from '@/src/features/auth/components/AuthLayout';
import { Button } from '@/src/components/ui';
import { fonts, radius, spacing } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';

export function PendingApprovalScreen() {
  const router = useRouter();
  const colors = useThemeColors();

  return (
    <AuthLayout variant="pending" title="Đang chờ phê duyệt"
      description="Quản trị viên hệ thống đang xem xét thông tin đăng ký của bạn.">
      <View style={[styles.notice, { backgroundColor: colors.muted }]}>
        <Ionicons name="information-circle-outline" size={21} color={colors.accent} accessible={false} />
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          Bạn có thể đăng nhập sau khi tài khoản được phê duyệt.
        </Text>
      </View>
      <Button title="Về đăng nhập" onPress={() => router.replace('/(auth)/login')} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  notice: { borderRadius: radius.md, padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  body: { flex: 1, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21 },
});
