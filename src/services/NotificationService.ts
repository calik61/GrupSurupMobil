import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { Platform } from 'react-native';
import { registerDeviceToken } from './ApiService';
import NotificationStore from '../store/NotificationStore';

const CHANNEL_ID = 'default';

class NotificationService {

  async requestPermission(): Promise<boolean> {
    const status = await messaging().requestPermission();
    return (
      status === messaging.AuthorizationStatus.AUTHORIZED ||
      status === messaging.AuthorizationStatus.PROVISIONAL
    );
  }

  async getAndRegisterToken(nickname: string): Promise<string | null> {
  try {
    if (Platform.OS === 'ios') {
      await messaging().registerDeviceForRemoteMessages();
    }
    const token = await messaging().getToken();
    console.log('🔑 FCM Token alındı:', token);
    await registerDeviceToken({ nickname, token, platform: Platform.OS as 'ios' | 'android' });
    return token;
  } catch (e) {
    console.error('Token hatası:', e);
    return null;
  }
}

  onTokenRefresh(cb: (t: string) => void) {
    return messaging().onTokenRefresh(async (token) => {
      console.log('🔄 FCM Token yenilendi');
      await registerDeviceToken({ token, platform: Platform.OS as 'ios' | 'android' });
      cb(token);
    });
  }

  async createNotifeeChannel() {
    await notifee.createChannel({
      id: CHANNEL_ID,
      name: 'Genel Bildirimler',
      importance: AndroidImportance.HIGH,
    });
  }

  // SignalR ve FCM foreground'dan ortak kullanılır
  async showLocalNotification(title: string, body: string) {
    await notifee.displayNotification({
      title,
      body,
      android: {
        channelId: CHANNEL_ID,
        importance: AndroidImportance.HIGH,
        pressAction: { id: 'default' },
        // Bildirime tıklanınca uygulamayı öne getir
        fullScreenAction: { id: 'default' },
      },
      ios: {
        sound: 'default',
        foregroundPresentationOptions: {
          alert: true,
          badge: true,
          sound: true,
        },
      },
    });
  }

  // ── FCM Foreground Handler ────────────────────────────────
  // Uygulama AÇIKKEN gelen FCM mesajlarını yakala
  setupForegroundFCMHandler(): () => void {
    return messaging().onMessage(async (remoteMessage) => {
      console.log('☁️ FCM Foreground mesaj geldi:', remoteMessage);

      const title = remoteMessage.notification?.title ?? 'Bildirim';
      const body  = remoteMessage.notification?.body  ?? '';

      // Notifee ile göster (FCM foreground'da otomatik göstermez)
      await this.showLocalNotification(title, body);

      // Store'a ekle
      NotificationStore.add({
        title,
        body,
        source: 'fcm',
        data: remoteMessage.data as Record<string, any>,
      });
    });
  }

  // ── FCM Background Handler ────────────────────────────────
  // App.tsx modül seviyesinde çağrılmalı
  // Uygulama ARKA PLANDA iken FCM otomatik sistem bildirimi gösterir
  // Biz sadece store'a ekleriz (UI için)
  setupBackgroundFCMHandler() {
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      console.log('☁️ FCM Background mesaj geldi:', remoteMessage);

      NotificationStore.add({
        title: remoteMessage.notification?.title ?? 'Bildirim',
        body:  remoteMessage.notification?.body  ?? '',
        source: 'fcm',
        data: remoteMessage.data as Record<string, any>,
      });
    });
  }

  // ── Uygulama Kapalıyken Bildirime Tıklanınca ─────────────
  async getInitialNotification(): Promise<FirebaseMessagingTypes.RemoteMessage | null> {
    const msg = await messaging().getInitialNotification();
    if (msg) {
      console.log('🚀 Uygulama bildirimle açıldı:', msg);
    }
    return msg;
  }
}

export default new NotificationService();