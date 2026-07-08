import { useState, useEffect } from 'react';
import NotificationService from '../services/NotificationService';

export const useNotification = () => {
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        // İzin iste
        const granted = await NotificationService.requestPermission();
        setPermissionGranted(granted);

        if (granted) {
          // Token al & API'ye gönder
          const token = await NotificationService.getAndRegisterToken();
          console.log('🔑 FCM Token:', token);
          setFcmToken(token);

          // Foreground handler başlat
          // await NotificationService.setupForegroundHandler();
          NotificationService.setupForegroundFCMHandler();
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    init();

    // Token yenileme dinleyici
    const unsubscribeRefresh = NotificationService.onTokenRefresh(setFcmToken);

    return () => {
      unsubscribeRefresh();
    };
  }, []);

  return { fcmToken, permissionGranted, loading, error };
};