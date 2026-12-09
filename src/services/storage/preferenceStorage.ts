import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Non-secret, per-device preferences (SecureStore on device, localStorage on web). */
const safeKey = (key: string) => key.replace(/[^\w.-]/g, '_');
const preferenceStorage = {
  getItem: async (key: string) => Platform.OS === 'web' ? (typeof localStorage === 'undefined' ? null : localStorage.getItem(safeKey(key))) : SecureStore.getItemAsync(safeKey(key)),
  setItem: async (key: string, value: string) => { if (Platform.OS === 'web') localStorage.setItem(safeKey(key), value); else await SecureStore.setItemAsync(safeKey(key), value); },
};
export default preferenceStorage;
