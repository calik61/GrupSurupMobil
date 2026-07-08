// Örnek URL — gerçek backend'inle değiştir
 const API_BASE_URL = 'http://192.168.1.102:5049';
// ApiService.ts
//const API_BASE_URL = 'http://10.0.2.2:5049'; // emülatör için — gerçek telefonda kendi IP'in

export interface TokenPayload {
  nickname: string;
  token: string;
  platform: 'ios' | 'android';
}

export const registerDeviceToken = async (payload: TokenPayload): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/message/register-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        Nickname: payload.nickname,
        FcmToken: payload.token,
        Platform: payload.platform,
      }),
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    console.log('✅ Token backend\'e kaydedildi:', data);
  } catch (error) {
    console.error('❌ Token gönderilemedi:', error);
    throw error;
  }
};