import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_ID_KEY = '@app_device_id';

/**
 * Basit bir UUID v4 üretir (harici kütüphane gerektirmez)
 */
function generateUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * AsyncStorage'da daha önce kaydedilmiş bir deviceId varsa onu döner,
 * yoksa yeni bir tane üretip kaydeder. Böylece uygulama her açıldığında
 * aynı deviceId kullanılmış olur.
 */
export const getOrCreateDeviceId = async () => {
  try {
    const existing = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;

    const newId = generateUuid();
    await AsyncStorage.setItem(DEVICE_ID_KEY, newId);
    return newId;
  } catch (e) {
    console.log('getOrCreateDeviceId hata:', e);
    // Storage okunamazsa bile en azından bu oturum için bir id döndür
    return generateUuid();
  }
};