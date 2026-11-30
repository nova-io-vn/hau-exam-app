import { Tabs } from 'expo-router';
import { useThemeColors } from '@/src/theme/useThemeColors';
import { FloatingTabBar } from './FloatingTabBar';
import { useAuth } from '@/src/app/providers/AppProviders';
import { tabLabelsByRole, type MobileRole } from './roleNavigation';

export function RoleBasedNavigator() {
  const colors = useThemeColors();
  const role = (useAuth().session?.role || 'USER') as MobileRole;
  const labels = tabLabelsByRole[role];
  return <Tabs tabBar={props => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}>
    <Tabs.Screen name="index" options={{ title: labels.index, tabBarAccessibilityLabel: labels.index }} />
    <Tabs.Screen name="questions" options={{ title: labels.questions, tabBarAccessibilityLabel: labels.questions }} />
    <Tabs.Screen name="ai" options={{ href: null, title: 'Tạo bằng AI' }} />
    <Tabs.Screen name="documents" options={{ href: null, title: 'Tài liệu' }} />
    <Tabs.Screen name="messages" options={{ title: labels.messages, tabBarAccessibilityLabel: labels.messages }} />
    <Tabs.Screen name="notifications" options={{ href: null, title: 'Thông báo' }} />
    <Tabs.Screen name="more" options={{ title: labels.more, tabBarAccessibilityLabel: labels.more }} />
  </Tabs>;
}
