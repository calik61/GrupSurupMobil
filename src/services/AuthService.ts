const API_BASE_URL = 'http://192.168.1.102:5049'; // emülatörde 10.0.2.2 yap gerekirse

export interface AuthResult {
  success: boolean;
  message: string;
}

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; data: any }> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  let data: any = text;
  try { data = JSON.parse(text); } catch { /* düz metinse öyle bırak */ }
  return { ok: response.ok, data };
}

export const registerUser = async (nickname: string, password: string): Promise<AuthResult> => {
  try {
    const { ok, data } = await postJson(`${API_BASE_URL}/api/auth/register`, { nickname, password });
    if (!ok) {
      return { success: false, message: data?.message || 'Kayıt başarısız.' };
    }
    return { success: true, message: data?.message || 'Kayıt başarılı.' };
  } catch (e) {
    return { success: false, message: 'Sunucuya ulaşılamadı.' };
  }
};

export const loginUser = async (nickname: string, password: string): Promise<AuthResult> => {
  try {
    const { ok, data } = await postJson(`${API_BASE_URL}/api/auth/login`, { nickname, password });
    if (!ok) {
      return { success: false, message: data?.message || 'Giriş başarısız.' };
    }
    return { success: true, message: data?.message || 'Giriş başarılı.' };
  } catch (e) {
    return { success: false, message: 'Sunucuya ulaşılamadı.' };
  }
};