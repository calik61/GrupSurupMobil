import * as signalR from '@microsoft/signalr';
import { Message, ConnectionStatus } from '../types';

const HUB_URL = 'http://192.168.1.102:5049/chatHub';

export interface UserStatus {
  nickname: string;
  isOnline: boolean;
}

type StatusListener   = (s: ConnectionStatus) => void;
type MessageListener  = (m: Message) => void;
type UserListListener = (users: UserStatus[]) => void;
type UserEventListener = (nickname: string) => void;

class ChatService {
  private connection: signalR.HubConnection | null = null;
  private status: ConnectionStatus = 'idle';
  private myNickname = '';
  private lastUserList: UserStatus[] = [];

  private statusListeners:   Set<StatusListener>    = new Set();
  private messageListeners:  Set<MessageListener>   = new Set();
  private userListListeners: Set<UserListListener>  = new Set();
  private userJoinListeners: Set<UserEventListener> = new Set();
  private userLeftListeners: Set<UserEventListener> = new Set();

  // ─── Bağlan ───────────────────────────────────────────────

  async connect(nickname: string): Promise<void> {
    this.myNickname = nickname;

    this.connection = new signalR.HubConnectionBuilder()
    .withUrl('http://192.168.1.102:5049/chatHub')
    .withAutomaticReconnect([0, 2000, 5000, 10000])
    .configureLogging(signalR.LogLevel.Debug)
    .build();

    this.registerHandlers();

    this.connection.onreconnecting(() => this.setStatus('connecting'));
    this.connection.onreconnected(async () => {
      this.setStatus('connected');
      await this.connection?.invoke('Register', nickname);
    });
    this.connection.onclose(() => this.setStatus('disconnected'));

    try {
      this.setStatus('connecting');
      await this.connection.start();
      await this.connection.invoke('Register', nickname);
      this.setStatus('connected');
      console.log('✅ Chat bağlandı:', nickname);
    } catch (e) {
      console.error('❌ Chat bağlantı hatası:', e);
      this.setStatus('error');
      try { await this.connection?.stop(); } catch {}
      this.connection = null;
      throw e;
    }
  }

  async disconnect(): Promise<void> {
    await this.connection?.stop();
    this.connection = null;
    this.myNickname = '';
    this.lastUserList = [];
    this.setStatus('idle');
  }

  // ─── Mesaj Gönder ─────────────────────────────────────────

  async sendMessage(toNickname: string, message: string): Promise<void> {
    if (this.connection?.state !== signalR.HubConnectionState.Connected) {
      throw new Error('Bağlantı yok');
    }
    await this.connection.invoke('SendPrivateMessage', toNickname, message);
  }

  // ─── Event Handler'lar ────────────────────────────────────

  private registerHandlers() {
    if (!this.connection) return;

    this.connection.on('ReceivePrivateMessage', (payload: {
      from: string;
      message: string;
      sentAt: string;
    }) => {
      console.log('💬 Mesaj geldi:', payload);
      const msg: Message = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        from: payload.from,
        message: payload.message,
        sentAt: new Date(payload.sentAt),
        isMine: payload.from === this.myNickname,
      };
      this.messageListeners.forEach(l => l(msg));
    });

    this.connection.on('UserList', (users: UserStatus[]) => {
      console.log('👥 Kullanıcı listesi:', users);
      this.lastUserList = users;
      this.userListListeners.forEach(l => l(users));
    });

    this.connection.on('UserJoined', (nickname: string) => {
      console.log('🟢 Katıldı:', nickname);
      this.userJoinListeners.forEach(l => l(nickname));
    });

    this.connection.on('UserLeft', (nickname: string) => {
      console.log('🔴 Ayrıldı:', nickname);
      this.userLeftListeners.forEach(l => l(nickname));
    });
  }

  // ─── Subscribe ────────────────────────────────────────────

  onStatusChange(l: StatusListener)     { this.statusListeners.add(l);   l(this.status); return () => this.statusListeners.delete(l); }
  onMessage(l: MessageListener)         { this.messageListeners.add(l);  return () => this.messageListeners.delete(l); }
  onUserList(l: UserListListener)       { this.userListListeners.add(l); l(this.lastUserList); return () => this.userListListeners.delete(l); }
  onUserJoined(l: UserEventListener)    { this.userJoinListeners.add(l); return () => this.userJoinListeners.delete(l); }
  onUserLeft(l: UserEventListener)      { this.userLeftListeners.add(l); return () => this.userLeftListeners.delete(l); }

  getStatus()    { return this.status; }
  getNickname()  { return this.myNickname; }

  private setStatus(s: ConnectionStatus) {
    this.status = s;
    this.statusListeners.forEach(l => l(s));
  }
}

export default new ChatService();