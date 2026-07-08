 
// Kendi backend base URL'inizi buraya yazın
const BASE_URL = 'http://193.111.78.161:1071/openapi'; 

// Bearer token
const BEARER_TOKEN =
  'UL_TBo93ji_XXq7_3c279URRbrLepNfwUdYsbKeJMPOys55sAazrwnn9qCZUkbhd';

const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${BEARER_TOKEN}`,
};

const DEFAULT_TIMEOUT_MS = 10000;

/**
 * fetch'i timeout ile sarmalayan küçük yardımcı
 */
function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  return fetch(url, { ...options, signal: controller.signal }).finally(() =>
    clearTimeout(timeoutId),
  );
}

/**
 * FCM token'ı backend'e kaydeder / günceller
 * POST /openapi/Me/Device/Set
 */
export const setDeviceToken = async ({ platform, deviceId, token }) => {
  try {
    const response = await fetchWithTimeout(`${BASE_URL}/Me/Device/Set`, {
      method: 'POST',
      headers: DEFAULT_HEADERS,
      body: JSON.stringify({ platform, deviceId, token }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    // Body boş dönebilir, JSON parse hatasını yutuyoruz
    const data = await response.json().catch(() => null);
    return data;
  } catch (error) {
    console.error('setDeviceToken error:', error.message);
    throw error;
  }
};