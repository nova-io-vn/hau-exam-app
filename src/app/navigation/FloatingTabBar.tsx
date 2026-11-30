import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/app/providers/AppProviders';
import { notificationApi } from '@/src/features/notifications/api/notificationApi';
import { fonts, radius, spacing } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { useAppTheme } from '@/src/theme/ThemePreferenceProvider';
import { primaryTabs, tabLabelsByRole } from './roleNavigation';

const icons = {
  index: ['home-outline', 'home'],
  messages: ['chatbubbles-outline', 'chatbubbles'],
  more: ['grid-outline', 'grid'],
  USER: ['document-text-outline', 'document-text'],
  SUBJECT_ADMIN: ['checkmark-done-outline', 'checkmark-done'],
  SYSTEM_ADMIN: ['settings-outline', 'settings'],
} as const;

export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const role = useAuth().session?.role ?? 'USER';
  const labels = tabLabelsByRole[role];
  const activeRoute = state.routes[state.index]?.name;
  const selectedTab = primaryTabs.find(tab => tab === activeRoute) ?? 'more';
  const [unread, setUnread] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);
  const { resolved } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const position = useSharedValue(primaryTabs.indexOf(selectedTab));
  const tabWidth = trackWidth / primaryTabs.length;
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * tabWidth }],
  }));

  useEffect(() => {
    const next = primaryTabs.indexOf(selectedTab);
    position.value = reduceMotion ? next : withTiming(next, { duration: 220, easing: Easing.out(Easing.cubic) });
  }, [position, reduceMotion, selectedTab]);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void notificationApi.unreadCount()
        .then(result => { if (active) setUnread(result.count); })
        .catch(() => undefined);
    };
    refresh();
    const timer = setInterval(refresh, 30_000);
    return () => { active = false; clearInterval(timer); };
  }, [activeRoute]);

  return (
    <View style={[styles.host, {
      paddingBottom: Math.max(insets.bottom, spacing.sm),
      paddingLeft: insets.left + spacing.lg,
      paddingRight: insets.right + spacing.lg,
      backgroundColor: colors.background,
    }]}>
      <View style={[styles.bar, {
      backgroundColor: resolved === 'dark' ? 'rgba(32,43,59,0.96)' : 'rgba(255,255,255,0.94)',
      borderColor: colors.border,
    }]}>
      <View style={styles.track} onLayout={event => setTrackWidth(event.nativeEvent.layout.width)}>
      {tabWidth > 0 && <Animated.View pointerEvents="none" style={[
        styles.indicator, { width: tabWidth - spacing.xs, backgroundColor: colors.accentSoft }, indicatorStyle,
      ]} />}
      {primaryTabs.map(name => {
        const route = state.routes.find(item => item.name === name);
        if (!route) return null;
        const selected = selectedTab === name;
        const label = labels[name];
        const icon = icons[name === 'questions' ? role : name][selected ? 1 : 0];
        const badge = name === 'more' && unread > 0;
        const color = selected ? colors.accent : colors.textSecondary;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={badge ? `${label}, ${unread} thông báo chưa đọc` : label}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (activeRoute !== name && !event.defaultPrevented) navigation.navigate(name, route.params);
            }}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.muted }]}>
            <View style={styles.iconWrap}>
              <Ionicons name={icon} size={22} color={color} accessible={false} />
              {badge && <View style={[styles.dot, { backgroundColor: colors.danger, borderColor: colors.surface }]} />}
            </View>
            <Text numberOfLines={1} style={[styles.label, { color, fontFamily: selected ? fonts.bold : fonts.semibold }]}>{label}</Text>
          </Pressable>
        );
      })}
      </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { alignItems: 'center', paddingTop: spacing.xs },
  bar: { width: '100%', maxWidth: 480, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.pill, padding: spacing.xs, elevation: 3, shadowColor: '#172033', shadowOpacity: 0.11, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
  track: { flexDirection: 'row', position: 'relative' },
  indicator: { position: 'absolute', left: spacing.xs / 2, top: 0, bottom: 0, borderRadius: radius.pill },
  item: { alignItems: 'center', borderRadius: radius.pill, flex: 1, gap: 1, justifyContent: 'center', minHeight: 56, minWidth: 0, paddingHorizontal: 2, paddingVertical: spacing.xs },
  iconWrap: { alignItems: 'center', borderRadius: radius.pill, height: 30, justifyContent: 'center', width: 48 },
  label: { fontSize: 12, lineHeight: 17, textAlign: 'center' },
  dot: { borderRadius: 6, borderWidth: 2, height: 12, position: 'absolute', right: 5, top: 1, width: 12 },
});
