import { useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppScreen } from '@/src/components/ui';
import type { MobileRole } from '@/src/app/navigation/roleNavigation';
import { useAuth } from '@/src/app/providers/AppProviders';
import { normalizeError } from '@/src/services/api/errors';
import { fonts, radius, spacing, typography } from '@/src/theme/tokens';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { aiApi, type SystemHelpResult } from '../api/aiApi';

type Turn = { question: string; previous?: string; result?: SystemHelpResult; error?: string };
type Destination = { title: string; path: Href };

const prompts: Record<MobileRole, string[]> = {
  USER: ['Cách tạo câu hỏi thủ công?', 'Cách gửi câu hỏi để duyệt?', 'Cách tải tài liệu AI?'],
  SUBJECT_ADMIN: ['Cách duyệt câu hỏi?', 'Cách quản lý ma trận đề?', 'Tôi xem thông báo ở đâu?'],
  SYSTEM_ADMIN: ['Cách tìm tài khoản giảng viên?', 'Cách cấu hình email?', 'Tôi xem thông báo ở đâu?'],
};

const sharedDestinations: Record<string, Destination> = {
  NOTIFICATIONS: { title: 'Mở thông báo', path: '/(tabs)/notifications' },
  PROFILE: { title: 'Mở hồ sơ', path: '/profile' },
};

// Only offer actions supported by this app and the signed-in role.
const destinations: Record<MobileRole, Record<string, Destination>> = {
  USER: {
    ...sharedDestinations,
    QUESTION_CREATE: { title: 'Tạo câu hỏi', path: '/question/create' },
    MY_QUESTIONS: { title: 'Mở câu hỏi của tôi', path: '/(tabs)/questions' },
    AI_GENERATE: { title: 'Tạo bằng AI', path: '/ai' },
    AI_DOCUMENTS: { title: 'Mở tài liệu AI', path: '/(tabs)/documents' },
  },
  SUBJECT_ADMIN: {
    ...sharedDestinations,
    QUESTION_REVIEW: { title: 'Mở hàng đợi duyệt', path: '/review' },
    EXAM_MATRICES: { title: 'Mở ma trận và đề thi', path: '/exams' },
  },
  SYSTEM_ADMIN: {
    ...sharedDestinations,
    USERS: { title: 'Mở danh sách giảng viên', path: '/admin/users' },
    SYSTEM_SETTINGS: { title: 'Mở cài đặt email', path: '/admin/email-settings' },
  },
};

export function SystemHelpScreen() {
  const router = useRouter();
  const role = useAuth().session?.role ?? 'USER';
  const colors = useThemeColors();
  const scroll = useRef<ScrollView>(null);
  const inFlight = useRef(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function send(value: string, retryIndex?: number) {
    const question = value.trim();
    if (!question || inFlight.current) return;

    const index = retryIndex ?? turns.length;
    const previous = retryIndex === undefined
      ? turns.findLast(turn => turn.result)?.question
      : turns[retryIndex]?.previous;
    inFlight.current = true;
    setBusy(true);
    if (retryIndex === undefined) setText('');

    function update(turn: Turn) {
      setTurns(current => index === current.length
        ? [...current, turn]
        : current.map((item, position) => position === index ? turn : item));
    }

    update({ question, previous });
    try {
      const result = await aiApi.systemHelp(question, previous);
      if (!result.answer?.trim()) throw new Error('Empty Kute response');
      update({ question, previous, result });
    } catch (cause) {
      update({ question, previous, error: normalizeError(cause).message });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <AppScreen>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.header, { borderColor: colors.border }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.iconButton}
            onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
            <Ionicons name="chevron-back" size={24} color={colors.accent} />
          </Pressable>
          <Image source={require('@/assets/images/kute-assistant.svg')} style={styles.avatar} contentFit="contain" accessible={false} />
          <View style={styles.flex}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Trợ lý Kute</Text>
            <Text style={[styles.caption, { color: colors.textSecondary }]}>Hỗ trợ HAU EXAM</Text>
          </View>
        </View>

        <ScrollView ref={scroll} style={styles.flex} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          onContentSizeChange={() => { if (turns.length) scroll.current?.scrollToEnd({ animated: true }); }}
          contentContainerStyle={styles.messages}>
          {!turns.length && (
            <View style={[styles.welcome, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.title, { color: colors.text }]}>Bạn cần hỗ trợ gì?</Text>
              <Text style={[styles.body, { color: colors.textSecondary }]}>Chọn câu hỏi gợi ý hoặc nhập câu hỏi của bạn.</Text>
              {prompts[role].map(prompt => (
                <Pressable key={prompt} accessibilityRole="button" onPress={() => void send(prompt)}
                  style={({ pressed }) => [styles.action, { backgroundColor: pressed ? colors.muted : colors.surface }]}>
                  <Text style={[styles.actionText, { color: colors.accent }]}>{prompt}</Text>
                  <Ionicons name="arrow-forward" size={18} color={colors.accent} accessible={false} />
                </Pressable>
              ))}
            </View>
          )}
          {turns.map((turn, index) => {
            const validActions = [...new Set(turn.result?.actions?.map(action => action.routeKey))]
              .map(key => destinations[role][key]).filter(Boolean);
            return (
              <View key={index} style={styles.turn}>
                <View style={[styles.bubble, styles.userBubble, { backgroundColor: colors.accent }]}>
                  <Text style={[styles.body, { color: colors.onAccent }]}>{turn.question}</Text>
                </View>
                {turn.result && <View style={[styles.bubble, styles.assistantBubble, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.caption, { color: colors.accent }]}>Kute</Text>
                  <Text style={[styles.body, { color: colors.text }]}>{turn.result.answer}</Text>
                  {validActions.map(item => (
                    <Pressable key={item.title} accessibilityRole="button" onPress={() => router.push(item.path)}
                      style={({ pressed }) => [styles.action, { backgroundColor: pressed ? colors.muted : colors.accentSoft }]}>
                      <Text style={[styles.actionText, { color: colors.accent }]}>{item.title}</Text>
                      <Ionicons name="chevron-forward" size={18} color={colors.accent} accessible={false} />
                    </Pressable>
                  ))}
                </View>}
                {!!turn.error && <View accessibilityLiveRegion="polite" style={[styles.bubble, { backgroundColor: colors.dangerSoft }]}>
                  <Text style={[styles.body, { color: colors.text }]}>{turn.error}</Text>
                  {index === turns.length - 1 && !busy && (
                    <Pressable accessibilityRole="button" onPress={() => void send(turn.question, index)} style={styles.action}>
                      <Text style={[styles.actionText, { color: colors.accent }]}>Thử lại</Text>
                    </Pressable>
                  )}
                </View>}
              </View>
            );
          })}
          {busy && <View accessibilityLiveRegion="polite" style={styles.waiting}>
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={[styles.caption, { color: colors.textSecondary }]}>Kute đang trả lời…</Text>
          </View>}
        </ScrollView>

        <View style={[styles.composer, { borderColor: colors.border }]}>
          <TextInput
            accessibilityLabel="Câu hỏi cho Kute"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={1000}
            placeholder="Nhập câu hỏi…"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Gửi câu hỏi" accessibilityState={{ disabled: busy || !text.trim() }}
            disabled={busy || !text.trim()} onPress={() => void send(text)}
            style={({ pressed }) => [styles.send, { backgroundColor: busy || !text.trim() ? colors.muted : pressed ? colors.accentActive : colors.accent }]}>
            <Ionicons name="arrow-up" size={24} color={busy || !text.trim() ? colors.textSecondary : colors.onAccent} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: spacing.sm },
  avatar: { width: 40, height: 40 },
  title: { fontFamily: fonts.bold, fontSize: typography.body, lineHeight: 24 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  caption: { fontFamily: fonts.semibold, fontSize: typography.caption, lineHeight: 18 },
  messages: { gap: spacing.md, paddingVertical: spacing.md },
  welcome: { gap: spacing.sm, borderRadius: radius.lg, padding: spacing.lg },
  action: { minHeight: 44, borderRadius: radius.sm, padding: spacing.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  actionText: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: typography.label, lineHeight: 20 },
  turn: { gap: spacing.sm },
  bubble: { gap: spacing.sm, maxWidth: '92%', padding: spacing.md, borderRadius: radius.lg },
  userBubble: { alignSelf: 'flex-end', borderBottomRightRadius: radius.sm },
  assistantBubble: { alignSelf: 'flex-start', borderWidth: StyleSheet.hairlineWidth, borderBottomLeftRadius: radius.sm },
  body: { fontFamily: fonts.regular, fontSize: typography.label, lineHeight: 22 },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 30 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, minHeight: 48, maxHeight: 120, borderRadius: radius.lg, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontFamily: fonts.regular, fontSize: typography.body, lineHeight: 24 },
  send: { width: 48, height: 48, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
});
