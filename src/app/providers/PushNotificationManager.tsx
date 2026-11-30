import { useEffect } from 'react';
import type { NotificationResponse } from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useAuth } from './AppProviders';
import { supportsDevicePush, syncExpoPushToken } from '@/src/services/notifications/pushService';

function openReference(router: ReturnType<typeof useRouter>, data: Record<string, unknown>) {
  const id = typeof data.referenceId === 'string' ? data.referenceId : undefined;
  if (!id) return;
  const type = typeof data.referenceType === 'string' ? data.referenceType.toUpperCase() : '';
  const notificationType = typeof data.type === 'string' ? data.type : '';
  if (type.includes('AI') || notificationType.startsWith('AI_')) router.push({ pathname: '/ai/job/[id]', params: { id } });
  else if (type.includes('QUESTION') || notificationType.startsWith('QUESTION_')) router.push({ pathname: '/question/[id]', params: { id } });
}

export function PushNotificationManager() {
  const router = useRouter();
  const { session } = useAuth();
  const identity = session ? session.userId ?? session.lecturerCode ?? true : null;

  useEffect(() => {
    if (!identity || !supportsDevicePush) return;

    let active = true;
    let removeSubscriptions: (() => void) | undefined;
    const handleResponse = (response: NotificationResponse) => {
      const data = response.notification.request.content.data;
      if (active && data && typeof data === 'object') openReference(router, data as Record<string, unknown>);
    };

    void import('expo-notifications').then(async Notifications => {
      if (!active) return;
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: true,
        }),
      });
      const responseSubscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
      removeSubscriptions = () => responseSubscription.remove();
      const tokenSubscription = Notifications.addPushTokenListener(token => {
        void syncExpoPushToken(token).catch(() => undefined);
      });
      removeSubscriptions = () => {
        responseSubscription.remove();
        tokenSubscription.remove();
      };
      const response = await Notifications.getLastNotificationResponseAsync();
      if (response) handleResponse(response);
    }).catch(() => undefined);

    return () => {
      active = false;
      removeSubscriptions?.();
    };
  }, [router, identity]);
  return null;
}
