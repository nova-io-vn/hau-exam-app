import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs';
import { type ComponentProps, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/app/providers/AppProviders';
import { notificationApi } from '@/src/features/notifications/api/notificationApi';
import { fonts, radius, spacing } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { primaryTabs, tabLabelsByRole } from './roleNavigation';

const icons = {
  index: ['speedometer-outline', 'speedometer'],
  messages: ['chatbubbles-outline', 'chatbubbles'],
  more: ['apps-outline', 'apps'],
  USER: ['document-text-outline', 'document-text'],
  SUBJECT_ADMIN: ['checkmark-done-outline', 'checkmark-done'],
  SYSTEM_ADMIN: ['settings-outline', 'settings'],
} as const;

function MovingTabIcon({ position, index, name, color, reduceMotion }: {
  position: SharedValue<number>;
  index: number;
  name: keyof typeof Ionicons.glyphMap;
  color: ComponentProps<typeof Ionicons>['color'];
  reduceMotion: boolean;
}) {
  const motion = useAnimatedStyle(() => {
    const emphasis = reduceMotion ? 0 : Math.max(0, 1 - Math.abs(position.value - index));
    return { transform: [{ translateY: -2 * emphasis }, { scale: 1 + 0.07 * emphasis }] };
  });
  return <Animated.View style={motion}><Ionicons name={name} size={22} color={color} accessible={false} /></Animated.View>;
}

export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const role = useAuth().session?.role ?? 'USER';
  const labels = tabLabelsByRole[role];
  const activeRoute = state.routes[state.index]?.name;
  const selectedTab = primaryTabs.find(tab => tab === activeRoute) ?? 'more';
  const [unread, setUnread] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);
  const reduceMotion = useReducedMotion();
  const selectedIndex = primaryTabs.indexOf(selectedTab);
  const position = useSharedValue(selectedIndex);
  const target = useSharedValue(selectedIndex);
  const tabWidth = trackWidth / primaryTabs.length;
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * tabWidth }],
  }));
  const lensStyle = useAnimatedStyle(() => {
    const stretch = reduceMotion ? 0 : Math.min(1, Math.abs(position.value - target.value));
    return { transform: [{ scaleX: 1 + stretch * 0.12 }, { scaleY: 1 - stretch * 0.08 }] };
  });

  useEffect(() => {
    target.value = selectedIndex;
    position.value = reduceMotion ? selectedIndex : withSpring(selectedIndex, {
      mass: 0.72,
      stiffness: 330,
      damping: 23,
      overshootClamping: true,
    });
  }, [position, reduceMotion, selectedIndex, target]);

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
      <View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
        <View style={styles.track} onLayout={event => setTrackWidth(event.nativeEvent.layout.width)}>
          {tabWidth > spacing.xs && (
            <Animated.View pointerEvents="none" style={[styles.indicator, { width: tabWidth - spacing.xs }, indicatorStyle]}>
              <Animated.View style={[styles.lens, {
                backgroundColor: colors.accentSoft,
                borderColor: colors.border,
                borderTopColor: colors.surface,
              }, lensStyle]} />
            </Animated.View>
          )}
          {primaryTabs.map((name, index) => {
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
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
            <View style={styles.iconWrap}>
              <MovingTabIcon position={position} index={index} name={icon} color={color} reduceMotion={reduceMotion} />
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
  bar: { width: '100%', maxWidth: 460, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.pill, padding: spacing.xs, elevation: 4, shadowColor: '#172033', shadowOpacity: 0.16, shadowRadius: 13, shadowOffset: { width: 0, height: 5 } },
  track: { flexDirection: 'row', position: 'relative', borderRadius: radius.pill, overflow: 'hidden' },
  indicator: { position: 'absolute', left: spacing.xs / 2, top: 0, bottom: 0 },
  lens: { flex: 1, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth },
  item: { alignItems: 'center', borderRadius: radius.pill, flex: 1, gap: 1, justifyContent: 'center', minHeight: 56, minWidth: 0, paddingHorizontal: 2, paddingVertical: spacing.xs },
  pressed: { opacity: 0.76 },
  iconWrap: { alignItems: 'center', borderRadius: radius.pill, height: 30, justifyContent: 'center', width: 48 },
  label: { fontSize: 12, lineHeight: 17, textAlign: 'center' },
  dot: { borderRadius: 6, borderWidth: 2, height: 12, position: 'absolute', right: 5, top: 1, width: 12 },
});
