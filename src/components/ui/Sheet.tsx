/* eslint-disable react-hooks/set-state-in-effect -- forms reset when opened and data loads on input change, as in the existing screens. */
import { useEffect, useMemo, useState, type PropsWithChildren, type ReactNode } from 'react';
import { searchKey } from '@/src/utils/searchKey';
import { Ionicons } from '@expo/vector-icons';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, radius, shadows, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';

type SheetProps = PropsWithChildren<{ visible: boolean; title: string; description?: string; onClose: () => void; footer?: ReactNode }>;

/** Bottom sheet used for forms and pickers. Content scrolls; the footer stays visible. */
export function BottomSheet({ visible, title, description, onClose, footer, children }: SheetProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
      <Pressable accessibilityLabel="Đóng" style={styles.backdrop} onPress={onClose} />
      <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <View style={[styles.grabber, { backgroundColor: colors.border }]} />
        <View style={styles.head}>
          <View style={styles.headCopy}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text>
            {description && <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Đóng" hitSlop={8} onPress={onClose} style={[styles.close, { backgroundColor: colors.muted }]}>
            <Ionicons name="close" size={20} color={colors.textSecondary} accessible={false} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body} style={styles.scroll}>{children}</ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

export type Choice = { value: string; label: string; description?: string };

/** Single-choice picker presented as a bottom sheet. */
export function ChoiceSheet({ visible, title, choices, selected, onPick, onClose, emptyText = 'Không có lựa chọn nào.', searchable = true }: { visible: boolean; title: string; choices: Choice[]; selected?: string | null; onPick: (value: string) => void; onClose: () => void; emptyText?: string; searchable?: boolean }) {
  const colors = useThemeColors();
  const [query, setQuery] = useState('');
  useEffect(() => { if (visible) setQuery(''); }, [visible]);
  const shown = useMemo(() => { const q = searchKey(query);
    if (!q) return choices;
    return choices.filter(choice => {
      const key = searchKey(choice.label + ' ' + (choice.description ?? ''));
      return key.includes(q);
    }); }, [choices, query]);
  return <BottomSheet visible={visible} title={title} onClose={onClose}>
    {searchable && <TextInput autoCorrect={false} clearButtonMode='while-editing' accessibilityLabel='Tìm kiếm' placeholder='Tìm kiếm…' placeholderTextColor={colors.textSecondary} value={query} onChangeText={setQuery} style={[styles.search, { borderColor: colors.border, color: colors.text, backgroundColor: colors.muted }]} />}
    {shown.length === 0 && <Text style={[styles.description, { color: colors.textSecondary }]}>{query ? 'Không có kết quả phù hợp.' : emptyText}</Text>}
    {shown.map(choice => {
      const active = choice.value === selected;
      return <Pressable key={choice.value} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => onPick(choice.value)} style={({ pressed }) => [styles.choice, { borderColor: active ? colors.accent : colors.borderLight, backgroundColor: active ? colors.accentSoft : colors.surface }, pressed && { opacity: 0.85 }]}>
        <View style={styles.headCopy}>
          <Text style={[styles.choiceLabel, { color: colors.text }]}>{choice.label}</Text>
          {choice.description && <Text style={[styles.choiceDescription, { color: colors.textSecondary }]}>{choice.description}</Text>}
        </View>
        {active && <Ionicons name="checkmark-circle" size={22} color={colors.accent} accessible={false} />}
      </Pressable>;
    })}
  </BottomSheet>;
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(10,18,28,0.45)' },
  sheet: { ...shadows.modal, maxHeight: '88%', borderTopLeftRadius: radius.lg + 6, borderTopRightRadius: radius.lg + 6, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: radius.pill, marginBottom: spacing.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, marginBottom: spacing.md },
  headCopy: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontFamily: fonts.bold, fontSize: typography.heading, lineHeight: 30 },
  description: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 21 },
  close: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 0 },
  body: { gap: spacing.md, paddingBottom: spacing.md },
  footer: { flexDirection: 'row', gap: spacing.md, paddingTop: spacing.md },
  search: { minHeight: 44, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, fontFamily: fonts.regular, fontSize: typography.body },
  choice: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  choiceLabel: { fontFamily: fonts.semibold, fontSize: typography.body, lineHeight: 22 },
  choiceDescription: { fontFamily: fonts.regular, fontSize: typography.caption, lineHeight: 18 },
});
