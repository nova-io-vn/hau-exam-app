import type { PropsWithChildren, ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Switch, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { fonts, radius, shadows, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';

type IconName = keyof typeof Ionicons.glyphMap;

/** Section title with an optional trailing action. */
export function SectionHeader({ title, action, onAction, count }: { title: string; action?: string; onAction?: () => void; count?: number }) {
  const colors = useThemeColors();
  return <View style={styles.sectionHeader}>
    <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{title}{typeof count === 'number' ? <Text style={{ color: colors.textSecondary }}>  {count}</Text> : null}</Text>
    {action && onAction && <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}><Text style={[styles.sectionAction, { color: colors.accent }]}>{action}</Text></Pressable>}
  </View>;
}

/** Grouped list container (iOS settings style). */
export function ListGroup({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const colors = useThemeColors();
  return <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.borderLight }, style]}>{children}</View>;
}

export function ListItem({ icon, iconTone = 'accent', title, subtitle, meta, right, onPress, first, destructive }: { icon?: IconName; iconTone?: 'accent' | 'success' | 'warning' | 'danger' | 'neutral'; title: string; subtitle?: string; meta?: string; right?: ReactNode; onPress?: () => void; first?: boolean; destructive?: boolean }) {
  const colors = useThemeColors();
  const tones = { accent: [colors.accentSoft, colors.accent], success: [colors.successSoft, colors.success], warning: [colors.warningSoft, colors.warning], danger: [colors.dangerSoft, colors.danger], neutral: [colors.muted, colors.textSecondary] } as const;
  const [soft, strong] = tones[iconTone];
  const content = <>
    {icon && <View style={[styles.itemIcon, { backgroundColor: soft }]}><Ionicons name={icon} size={20} color={strong} accessible={false} /></View>}
    <View style={styles.itemCopy}>
      <Text numberOfLines={2} style={[styles.itemTitle, { color: destructive ? colors.danger : colors.text }]}>{title}</Text>
      {subtitle && <Text numberOfLines={3} style={[styles.itemSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>}
      {meta && <Text numberOfLines={1} style={[styles.itemMeta, { color: colors.textSecondary }]}>{meta}</Text>}
    </View>
    {right}
    {onPress && !right && <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} accessible={false} />}
  </>;
  const border = !first && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border };
  if (!onPress) return <View style={[styles.item, border]}>{content}</View>;
  // Interactive controls in `right` must not sit inside the row's Pressable (nested buttons are invalid on web).
  if (right) return <View style={[styles.itemSplit, border]}>
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.item, styles.itemMain, pressed && { backgroundColor: colors.accentSoft }]}>
      {icon && <View style={[styles.itemIcon, { backgroundColor: soft }]}><Ionicons name={icon} size={20} color={strong} accessible={false} /></View>}
      <View style={styles.itemCopy}>
        <Text numberOfLines={2} style={[styles.itemTitle, { color: destructive ? colors.danger : colors.text }]}>{title}</Text>
        {subtitle && <Text numberOfLines={3} style={[styles.itemSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>}
        {meta && <Text numberOfLines={1} style={[styles.itemMeta, { color: colors.textSecondary }]}>{meta}</Text>}
      </View>
    </Pressable>
    <View style={styles.itemRight}>{right}</View>
  </View>;
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.item, border, pressed && { backgroundColor: colors.accentSoft }]}>{content}</Pressable>;
}

export function SwitchRow({ title, description, value, onChange, disabled, first }: { title: string; description?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean; first?: boolean }) {
  const colors = useThemeColors();
  return <View style={[styles.item, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }]}>
    <View style={styles.itemCopy}>
      <Text style={[styles.itemTitle, { color: colors.text }]}>{title}</Text>
      {description && <Text style={[styles.itemSubtitle, { color: colors.textSecondary }]}>{description}</Text>}
    </View>
    <Switch accessibilityLabel={title} value={value} disabled={disabled} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.border }} thumbColor={colors.white} />
  </View>;
}

/** Integer input with − / + buttons. */
export function Stepper({ label, value, onChange, min = 0, max = 999, step = 1, compact }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; compact?: boolean }) {
  const colors = useThemeColors();
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)));
  const button = (icon: IconName, next: number, disabled: boolean, name: string) => <Pressable accessibilityRole="button" accessibilityLabel={`${name} ${label}`} disabled={disabled} hitSlop={4} onPress={() => set(next)} style={[styles.stepButton, { backgroundColor: colors.muted }, disabled && { opacity: 0.4 }]}>
    <Ionicons name={icon} size={16} color={colors.text} accessible={false} />
  </Pressable>;
  return <View style={[styles.stepper, compact && styles.stepperCompact]} accessibilityLabel={`${label}: ${value}`}>
    {!compact && <Text style={[styles.stepLabel, { color: colors.text }]}>{label}</Text>}
    <View style={styles.stepControls}>
      {button('remove', value - step, value <= min, 'Giảm')}
      <Text style={[styles.stepValue, { color: value > 0 ? colors.text : colors.textSecondary }]}>{value}</Text>
      {button('add', value + step, value >= max, 'Tăng')}
    </View>
  </View>;
}

export function SegmentedControl<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  const colors = useThemeColors();
  return <View accessibilityRole="tablist" style={[styles.segment, { backgroundColor: colors.muted }]}>
    {options.map(option => {
      const active = option.value === value;
      return <Pressable key={option.value} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => onChange(option.value)} style={[styles.segmentItem, active && [{ backgroundColor: colors.surface }, shadows.card]]}>
        <Text numberOfLines={1} style={[styles.segmentText, { color: active ? colors.text : colors.textSecondary }]}>{option.label}</Text>
      </Pressable>;
    })}
  </View>;
}

/** Label/value pairs laid out in two columns. */
export function InfoGrid({ items }: { items: { label: string; value?: string | number | null; wide?: boolean }[] }) {
  const colors = useThemeColors();
  return <View style={styles.infoGrid}>{items.map(item => <View key={item.label} style={[styles.infoCell, item.wide && styles.infoWide]}>
    <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{item.label}</Text>
    <Text style={[styles.infoValue, { color: colors.text }]}>{item.value === undefined || item.value === null || item.value === '' ? '—' : String(item.value)}</Text>
  </View>)}</View>;
}

/** Small metric tile. */
export function StatTile({ label, value, icon, tone = 'accent' }: { label: string; value: string | number; icon: IconName; tone?: 'accent' | 'success' | 'warning' | 'danger' }) {
  const colors = useThemeColors();
  const tones = { accent: [colors.accentSoft, colors.accent], success: [colors.successSoft, colors.success], warning: [colors.warningSoft, colors.warning], danger: [colors.dangerSoft, colors.danger] } as const;
  const [soft, strong] = tones[tone];
  return <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
    <View style={[styles.statIcon, { backgroundColor: soft }]}><Ionicons name={icon} size={18} color={strong} accessible={false} /></View>
    <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
    <Text numberOfLines={2} style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
  </View>;
}

export function Notice({ tone = 'info', title, children }: PropsWithChildren<{ tone?: 'info' | 'warning' | 'danger' | 'success'; title?: string }>) {
  const colors = useThemeColors();
  const map = { info: [colors.infoSoft, colors.info, 'information-circle-outline'], warning: [colors.warningSoft, colors.warning, 'warning-outline'], danger: [colors.dangerSoft, colors.danger, 'alert-circle-outline'], success: [colors.successSoft, colors.success, 'checkmark-circle-outline'] } as const;
  const [soft, strong, icon] = map[tone];
  return <View accessibilityRole={tone === 'danger' ? 'alert' : undefined} style={[styles.notice, { backgroundColor: soft }]}>
    <Ionicons name={icon} size={20} color={strong} accessible={false} />
    <View style={styles.itemCopy}>
      {title && <Text style={[styles.itemTitle, { color: colors.text }]}>{title}</Text>}
      {typeof children === 'string' ? <Text style={[styles.itemSubtitle, { color: colors.text }]}>{children}</Text> : children}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 18, lineHeight: 26 },
  sectionAction: { fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 21 },
  group: { ...shadows.card, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  item: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  itemSplit: { flexDirection: 'row', alignItems: 'center' },
  itemMain: { flex: 1, minWidth: 0, paddingRight: spacing.sm },
  itemRight: { paddingRight: spacing.lg, flexDirection: 'row', alignItems: 'center' },
  itemIcon: { width: 38, height: 38, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  itemCopy: { flex: 1, minWidth: 0, gap: 2 },
  itemTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  itemSubtitle: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  itemMeta: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: 48 },
  stepperCompact: { minHeight: 36 },
  stepLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 21 },
  stepControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepButton: { width: 32, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 28, textAlign: 'center', fontFamily: fonts.bold, fontSize: typography.body, fontVariant: ['tabular-nums'] },
  segment: { flexDirection: 'row', borderRadius: radius.md, padding: 4, gap: 4 },
  segmentItem: { flex: 1, minHeight: 38, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm },
  segmentText: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  infoCell: { width: '50%', paddingRight: spacing.sm, gap: 2 },
  infoWide: { width: '100%' },
  infoLabel: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  infoValue: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  stat: { ...shadows.card, flex: 1, minWidth: 96, gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
  statIcon: { width: 32, height: 32, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  statValue: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums'] },
  statLabel: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 17 },
  notice: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', borderRadius: radius.md, padding: spacing.md },
});
