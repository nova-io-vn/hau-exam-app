import { api } from '@/src/services/api';

export type TelegramStatus = { connected: boolean; username?: string | null; linkedAt?: string | null };
export type TelegramLink = { url: string; expiresAt: string };
export type TelegramPreferences = { newUsers: boolean; actionable: boolean; systemEvents: boolean; loginEvents: boolean; questionPending: boolean; questionResubmitted: boolean; subjectEvents: boolean; assignments?: boolean | null; reviewResults?: boolean | null; aiResults?: boolean | null };
export type ChannelPreferences = { email: boolean; telegram: boolean };
export type TelegramAdminConfig = { configured: boolean; botUsername?: string | null; webhookStatus?: string | null; lastCheckedAt?: string | null };

export const telegramApi = {
  status: () => api.get<TelegramStatus>('/api/v1/telegram/status'),
  link: () => api.post<TelegramLink>('/api/v1/telegram/link'),
  test: () => api.post<void>('/api/v1/telegram/test'),
  unlink: () => api.post<void>('/api/v1/telegram/unlink'),
  preferences: () => api.get<TelegramPreferences>('/api/v1/telegram/preferences'),
  savePreferences: (value: TelegramPreferences) => api.put<void>('/api/v1/telegram/preferences', value),
  channels: () => api.get<ChannelPreferences>('/api/v1/notifications/channels'),
  saveChannels: (value: ChannelPreferences) => api.put<ChannelPreferences>('/api/v1/notifications/channels', value),
  admin: () => api.get<TelegramAdminConfig>('/api/v1/admin/telegram'),
  saveAdmin: (value: { botUsername: string; botToken?: string; enabled: boolean }) => api.put<TelegramAdminConfig>('/api/v1/admin/telegram', value),
  testAdmin: () => api.post<unknown>('/api/v1/admin/telegram/test'),
};
