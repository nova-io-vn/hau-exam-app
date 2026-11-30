import Constants from 'expo-constants';
import { Platform } from 'react-native';

const configuredBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined)?.trim() ||
  '';
const expoExtra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;

function resolveDeviceUrl(value: string) {
  const url = value.replace(/\/+$/, '');
  const loopback = /^(?:https?|wss?):\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/i;
  if (!__DEV__ || Platform.OS === 'web' || !loopback.test(url)) return url;

  // A physical device can use the LAN address that it already uses for Metro.
  const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (metroHost && metroHost !== 'localhost' && metroHost !== '127.0.0.1' &&
      !metroHost.endsWith('.exp.direct')) {
    return url.replace(loopback, match => match.replace(/localhost|127\.0\.0\.1/i, metroHost));
  }
  return url;
}

export const API_BASE_URL = resolveDeviceUrl(configuredBaseUrl);
export const WS_BASE_URL = resolveDeviceUrl(
  process.env.EXPO_PUBLIC_WS_BASE_URL?.trim() || API_BASE_URL.replace(/^http/, 'ws')
);
export const EXPO_PROJECT_ID =
  process.env.EXPO_PUBLIC_EXPO_PROJECT_ID?.trim() || expoExtra?.eas?.projectId?.trim() || '';

export function assertApiConfigured() {
  if (!API_BASE_URL) throw new Error('Ứng dụng chưa được cấu hình địa chỉ máy chủ.');
  if (!/^https?:\/\/(?:[\w.-]+|\[[\da-f:]+\])(?::\d+)?$/i.test(API_BASE_URL)) {
    throw new Error('Địa chỉ máy chủ phải gồm HTTP hoặc HTTPS, tên máy và cổng nếu có.');
  }
  if (Platform.OS !== 'web' && /^https?:\/\/(?:localhost|127\.0\.0\.1)(?=[:/]|$)/i.test(API_BASE_URL)) {
    throw new Error('Điện thoại không thể kết nối Gateway qua localhost. Hãy dùng địa chỉ LAN hoặc máy chủ triển khai.');
  }
}
