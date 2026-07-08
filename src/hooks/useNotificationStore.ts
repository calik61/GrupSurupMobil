import { useEffect, useState } from 'react';
import NotificationStore from '../store/NotificationStore';
import { AppNotification } from '../types';

export const useNotificationStore = () => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    const unsub = NotificationStore.subscribe(setNotifications);
    return unsub;
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return {
    notifications,
    unreadCount,
    markAllRead: () => NotificationStore.markAllRead(),
    markRead: (id: string) => NotificationStore.markRead(id),
    clear: () => NotificationStore.clear(),
  };
};