import type { DevicePushToken } from 'expo-notifications';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { EXPO_PROJECT_ID } from '@/src/config/env';
import { pushApi, type PushPlatform } from '@/src/features/notifications/api/pushApi';
import { secureStorage } from '@/src/services/storage/secureStorage';

export const supportsDevicePush = Platform.OS !== 'web' &&
  !(Platform.OS === 'android' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient);

function platform(): PushPlatform { return Platform.OS === 'ios' ? 'IOS' : 'ANDROID'; }
const pushTokenKey = 'hau-exam.push-token';
async function registerPushToken(token: string) { await pushApi.register({ token, platform: platform(), deviceIdentifier: Constants.deviceId || undefined }); await secureStorage.setItem(pushTokenKey, token); }

export async function syncExpoPushToken(devicePushToken?: DevicePushToken) {
  if (!EXPO_PROJECT_ID) throw new Error('Chưa cấu hình mã dự án Expo cho thông báo đẩy.');
  const Notifications = await import('expo-notifications');
  const token = (await Notifications.getExpoPushTokenAsync({ projectId: EXPO_PROJECT_ID, devicePushToken })).data;
  await registerPushToken(token);
  return token;
}

export async function enablePushNotifications() {
  if (!supportsDevicePush) throw new Error('Thông báo đẩy cần bản cài đặt HAU EXAM trên thiết bị.');
  if (!EXPO_PROJECT_ID) throw new Error('Chưa cấu hình mã dự án Expo cho thông báo đẩy.');
  const Notifications = await import('expo-notifications');
  const current = await Notifications.getPermissionsAsync();
  const permission = (current as unknown as { granted: boolean }).granted ? current : await Notifications.requestPermissionsAsync();
  if (!(permission as unknown as { granted: boolean }).granted) throw new Error('Thiết bị chưa cấp quyền nhận thông báo.');
  return syncExpoPushToken();
}

export async function disablePushNotifications(token: string) {
  await pushApi.unregister({ token, platform: platform(), deviceIdentifier: Constants.deviceId || undefined });
  await secureStorage.deleteItem(pushTokenKey);
}
export async function disableCurrentPushNotifications() { const token = await secureStorage.getItem(pushTokenKey); if (token) await disablePushNotifications(token); }
