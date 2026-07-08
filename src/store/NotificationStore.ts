import { AppNotification } from '../types';

type Listener = (notifications: AppNotification[]) => void;

class NotificationStore {
  private notifications: AppNotification[] = [];
  private listeners: Set<Listener> = new Set();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.notifications); // mevcut state'i hemen ver
    return () => this.listeners.delete(listener);
  }

  private emit() {
    const snapshot = [...this.notifications];
    this.listeners.forEach((l) => l(snapshot));
  }

  add(notification: Omit<AppNotification, 'id' | 'receivedAt' | 'read'>) {
    const item: AppNotification = {
      ...notification,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      receivedAt: new Date(),
      read: false,
    };
    this.notifications = [item, ...this.notifications].slice(0, 50); // max 50 tut
    this.emit();
    return item;
  }

  markAllRead() {
    this.notifications = this.notifications.map((n) => ({ ...n, read: true }));
    this.emit();
  }

  markRead(id: string) {
    this.notifications = this.notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n,
    );
    this.emit();
  }

  clear() {
    this.notifications = [];
    this.emit();
  }

  getUnreadCount(): number {
    return this.notifications.filter((n) => !n.read).length;
  }
}

export default new NotificationStore();