import * as signalR from '@microsoft/signalr';
import { AppState, AppStateStatus } from 'react-native';
import NotificationService from './NotificationService';
import NotificationStore from '../store/NotificationStore';
import { SocketStatus, ReceiveNotificationPayload } from '../types';

const HUB_URL = 'https://award-dress-proponent.ngrok-free.dev/hub/notification?Fluxify-Api-Key=HeDQZkNkEjhDIFcoAEZ9eI2ClSPB7VLpJCNmob9hct9R7_l5ocV9ff0Jd48VwNHx'; // SignalR hub URL'ini buraya yaz

type StatusListener = (status: SocketStatus) => void;

class SocketService {
  private connection: signalR.HubConnection | null = null;
  private status: SocketStatus = 'idle';
  private statusListeners: Set<StatusListener> = new Set();
  private appStateSubscription: any = null;
  private shouldBeConnected = false;

  // ─── Public API ───────────────────────────────────────────

  start(token?: string) {
    this.shouldBeConnected = true;
    this.buildConnection(token);
    this.connect();
    this.listenAppState();
  }

  stop() {
    this.shouldBeConnected = false;
    this.cleanup();
    this.setStatus('idle');
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => this.statusListeners.delete(listener);
  }

  getStatus(): SocketStatus {
    return this.status;
  }

  // Test — ReceiveNotification'ı simüle eder
  sendTestNotification() {
    const payload: ReceiveNotificationPayload = {
      title: '🔌 SignalR Test Bildirimi',
      body: 'SignalR üzerinden gelen test mesajı!',
      data: { screen: 'home', test: true },
    };
    this.handleReceiveNotification(payload);
  }

  // ─── Bağlantı Kurulum ─────────────────────────────────────

  private buildConnection(token?: string) {
    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, {
        // Token varsa ekle
        accessTokenFactory: token ? () => token : undefined,
        // Transport önceliği
        transport: signalR.HttpTransportType.WebSockets,
        skipNegotiation: true, // sadece WebSocket kullanıyorsa true yap
                               // LongPolling de destekliyorsa false yap
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000]) // retry aralıkları
      .configureLogging(signalR.LogLevel.Information)
      .build();

    // ── Event Dinleyicileri ──
    this.registerHandlers();

    // ── Bağlantı durum callback'leri ──
    this.connection.onreconnecting(() => {
      console.log('🔄 SignalR yeniden bağlanıyor…');
      this.setStatus('connecting');
    });

    this.connection.onreconnected((connectionId) => {
      console.log('✅ SignalR yeniden bağlandı. ID:', connectionId);
      this.setStatus('connected');
    });

    this.connection.onclose((error) => {
      console.log('🔴 SignalR bağlantısı kapandı', error ?? '');
      this.setStatus('disconnected');
      if (this.shouldBeConnected) {
        this.scheduleReconnect();
      }
    });
  }

  // ─── Event Handler'ları ───────────────────────────────────

  private registerHandlers() {
    if (!this.connection) return;

    // ★ Ana event — backend'den gelen bildirim
    this.connection.on('ReceiveNotification', (payload: ReceiveNotificationPayload) => {
      console.log('═══════════════════════════════════');
      console.log('📩 ReceiveNotification EVENT GELDİ');
      console.log('───────────────────────────────────');
      console.log('📌 Title   :', payload?.title);
      console.log('📝 Body    :', payload?.body);
      console.log('📦 Data    :', JSON.stringify(payload?.data, null, 2));
      console.log('🕐 Time    :', new Date().toLocaleTimeString('tr-TR'));
      console.log('🔵 Full    :', JSON.stringify(payload, null, 2));
      console.log('═══════════════════════════════════');

      this.handleReceiveNotification(payload);
    });

    // Başka event'ler varsa buraya ekle
    // this.connection.on('AnotherEvent', (data) => { ... });
  }

  private async handleReceiveNotification(payload: ReceiveNotificationPayload) {
    if (!payload?.title) {
      console.warn('⚠️ ReceiveNotification: payload eksik!', payload);
      return;
    }

    const { title, body = '', data } = payload;

    // 1) Sistem bildirimi göster
    await NotificationService.showLocalNotification(title, body);

    // 2) Store'a ekle → UI güncellenir
    NotificationStore.add({ title, body, source: 'socket', data });
  }

  // ─── Bağlan ───────────────────────────────────────────────

  private async connect() {
    if (!this.connection) return;
    if (this.connection.state === signalR.HubConnectionState.Connected) return;

    this.setStatus('connecting');
    console.log('🔌 SignalR bağlanıyor…');

    try {
      await this.connection.start();
      console.log('✅ SignalR bağlandı. ID:', this.connection.connectionId);
      this.setStatus('connected');
    } catch (e) {
      console.error('❌ SignalR bağlantı hatası:', e);
      this.setStatus('error');
      if (this.shouldBeConnected) {
        this.scheduleReconnect();
      }
    }
  }

  // ─── Yeniden Bağlanma (manuel fallback) ──────────────────

  private reconnectAttempts = 0;
  private readonly MAX_RECONNECT = 5;
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;

  private scheduleReconnect() {
    if (this.reconnectAttempts >= this.MAX_RECONNECT) {
      console.warn('❌ Max yeniden bağlanma denemesi aşıldı');
      this.setStatus('error');
      return;
    }

    const delay = 2000 * Math.pow(2, this.reconnectAttempts);
    this.reconnectAttempts++;
    console.log(`⏳ ${delay}ms sonra yeniden bağlanılacak…`);

    this.reconnectTimeout = setTimeout(() => {
      if (this.shouldBeConnected) this.connect();
    }, delay);
  }

  // ─── AppState ─────────────────────────────────────────────

  private listenAppState() {
    this.appStateSubscription = AppState.addEventListener(
      'change',
      async (state: AppStateStatus) => {
        if (state === 'active') {
          if (
            this.shouldBeConnected &&
            this.connection?.state !== signalR.HubConnectionState.Connected
          ) {
            console.log('📱 Ön plana geçti → SignalR yeniden bağlanıyor');
            this.reconnectAttempts = 0;
            await this.connect();
          }
        } else {
          console.log('📱 Arka plana geçti → SignalR kapatılıyor');
          await this.connection?.stop();
          this.setStatus('disconnected');
        }
      },
    );
  }

  // ─── Temizlik ─────────────────────────────────────────────

  private async cleanup() {
    this.shouldBeConnected = false;

    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.connection) {
      await this.connection.stop();
      this.connection = null;
    }

    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }
  }

  private setStatus(s: SocketStatus) {
    this.status = s;
    this.statusListeners.forEach((l) => l(s));
  }
}

export default new SocketService();