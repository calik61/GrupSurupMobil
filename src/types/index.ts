export type NotificationSource = 'fcm' | 'socket';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  source: NotificationSource;
  data?: Record<string, any>;
  receivedAt: Date;
  read: boolean;
}

export type SocketStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

// Backend'den ReceiveNotification event'iyle gelen payload
export interface ReceiveNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
}

export interface Message {
  id: string;
  from: string;
  message: string;
  sentAt: Date;
  isMine: boolean;
}

export interface ChatUser {
  nickname: string;
  isOnline: boolean;
}

export type ConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface ChatUser {
  nickname: string;
  isOnline: boolean;
}