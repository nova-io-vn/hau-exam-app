import { PropsWithChildren } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { AppScreen } from '@/src/components/ui';
import { fonts, radius, spacing } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';

const icons = { login: 'person-outline', register: 'person-add-outline', pending: 'time-outline' } as const;
const revealCard = FadeInDown.duration(320).withInitialValues({ transform: [{ translateY: 10 }] }).reduceMotion(ReduceMotion.System);

export function AuthLayout({ title, description, children, variant = 'login' }: PropsWithChildren<{
  title: string;
  description: string;
  variant?: keyof typeof icons;
}>) {
  const palette = useThemeColors();
  return (
    <AppScreen scroll>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.content}>
        <View style={styles.brand}>
          <Image source={require('@/assets/images/icon.png')} style={styles.logo} accessible={false} />
          <Text style={[styles.wordmark, { color: palette.text }]}>HAU EXAM</Text>
        </View>
        <Animated.View entering={revealCard} style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderLight }]}>
          <View style={styles.heading}>
            <View style={[styles.mark, { backgroundColor: variant === 'pending' ? palette.warningSoft : palette.accentSoft }]}>
              <Ionicons name={icons[variant]} size={23} color={variant === 'pending' ? palette.warning : palette.accent} accessible={false} />
            </View>
            <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>{title}</Text>
            <Text style={[styles.description, { color: palette.textSecondary }]}>{description}</Text>
          </View>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%', maxWidth: 440, alignSelf: 'center', marginVertical: spacing.md,
    gap: spacing.lg,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs },
  logo: { width: 34, height: 34, borderRadius: 9 },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.lg, gap: spacing.lg },
  mark: { width: 46, height: 46, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  wordmark: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26 },
  heading: { gap: spacing.sm },
  title: { fontFamily: fonts.bold, fontSize: 29, lineHeight: 37, letterSpacing: -0.7 },
  description: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 24 },
});
