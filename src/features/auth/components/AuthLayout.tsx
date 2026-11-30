import { PropsWithChildren } from 'react';
import { Image, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { AppScreen } from '@/src/components/ui';
import { fonts, spacing } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';

export function AuthLayout({ title, description, children }: PropsWithChildren<{ title: string; description: string }>) {
  const palette = useThemeColors();
  return (
    <AppScreen scroll>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.content}>
        <View style={[styles.brand, { borderBottomColor: palette.border }]}>
          <Image source={require('@/assets/images/icon.png')} style={styles.logo} accessible={false} />
          <Text style={[styles.wordmark, { color: palette.text }]}>HAU EXAM</Text>
        </View>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>{title}</Text>
          <Text style={[styles.description, { color: palette.textSecondary }]}>{description}</Text>
        </View>
        {children}
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 420, alignSelf: 'center', paddingTop: 40, paddingBottom: 24, gap: spacing.xl },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingBottom: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth },
  logo: { width: 28, height: 28, borderRadius: 6 },
  wordmark: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26 },
  heading: { gap: spacing.sm },
  title: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 40 },
  description: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 24 },
});
