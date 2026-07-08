import { Platform } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import { setDeviceToken } from './api';
import { getOrCreateDeviceId } from './deviceId';

/**
 * Bildirim izni ister (iOS için zorunlu, Android 13+ için de gerekli)
 */
export const requestNotificationPermission = async () => {
  const authStatus = await messaging().requestPermission();
  const enabled =
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL;

  return enabled;
};

/**
 * FCM token'ı alır ve backend'e gönderir
 */
export const registerFcmToken = async () => {
  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) {
    console.log('Bildirim izni verilmedi');
    return null;
  }

  const fcmToken = await messaging().getToken();
  const deviceId = await getOrCreateDeviceId();
  const platform = Platform.OS; // 'ios' | 'android'

  console.log('FCM Token:', fcmToken);

  try {
    await setDeviceToken({
      platform,
      deviceId,
      token: fcmToken,
    });
    console.log('Device/Set başarıyla gönderildi');
  } catch (e) {
    console.log('Device/Set gönderilemedi', e);
  }

  return fcmToken;
};

/**
 * Token yenilendiğinde (refresh) tekrar backend'e gönder
 */
export const listenTokenRefresh = () => {
  return messaging().onTokenRefresh(async (newToken) => {
    const deviceId = await getOrCreateDeviceId();
    const platform = Platform.OS;
    try {
      await setDeviceToken({ platform, deviceId, token: newToken });
      console.log('Token refresh -> backend güncellendi');
    } catch (e) {
      console.log('Token refresh gönderilemedi', e);
    }
  });
};

/**
 * Foreground (uygulama açıkken) gelen bildirimleri dinler
 */
export const listenForegroundMessages = (onMessageCallback) => {
  return messaging().onMessage(async (remoteMessage) => {
    console.log('Foreground bildirim geldi:', remoteMessage);
    if (onMessageCallback) onMessageCallback(remoteMessage);
  });
};

/**
 * Background / quit state'ten bildirime tıklayarak açılma durumunu yakalar
 * (index.js içinde setBackgroundMessageHandler ayrıca tanımlanmalı)
 */
export const setupBackgroundHandlers = () => {
  messaging().onNotificationOpenedApp((remoteMessage) => {
    console.log('Bildirime tıklanarak açıldı (background):', remoteMessage);
  });

  messaging()
    .getInitialNotification()
    .then((remoteMessage) => {
      if (remoteMessage) {
        console.log('Bildirime tıklanarak açıldı (quit state):', remoteMessage);
      }
    });
};