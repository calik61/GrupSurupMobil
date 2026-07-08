import { Message, ChatUser } from '../types';
import { UserStatus } from '../services/ChatService';

type Listener<T> = (data: T) => void;

class ChatStore {
  private conversations: Map<string, Message[]> = new Map();
  private users: ChatUser[] = [];
  private msgListeners:  Set<Listener<Map<string, Message[]>>> = new Set();
  private userListeners: Set<Listener<ChatUser[]>> = new Set();

  // ─── Mesajlar ─────────────────────────────────────────────

  addMessage(partnerNickname: string, msg: Message) {
    const key = partnerNickname;
    const existing = this.conversations.get(key) ?? [];
    this.conversations.set(key, [...existing, msg]);
    this.msgListeners.forEach(l => l(new Map(this.conversations)));
  }

  getMessages(partnerNickname: string): Message[] {
    return this.conversations.get(partnerNickname) ?? [];
  }

  getUnreadCount(partnerNickname: string): number {
    return this.conversations.get(partnerNickname)?.filter(m => !m.isMine && !m.read).length ?? 0;
  }

  // ─── Kullanıcılar ─────────────────────────────────────────

  // Backend'den gelen TAM liste (herkes + online durumu)
  setUsers(users: UserStatus[]) {
    this.users = users.map(u => ({ nickname: u.nickname, isOnline: u.isOnline }));
    this.userListeners.forEach(l => l([...this.users]));
  }

  // Biri online/offline olduğunda (UserJoined/UserLeft) tek kullanıcının durumunu güncelle
  setUserOnline(nickname: string, isOnline: boolean) {
    const idx = this.users.findIndex(u => u.nickname === nickname);
    if (idx >= 0) {
      this.users = this.users.map((u, i) => i === idx ? { ...u, isOnline } : u);
    } else {
      this.users = [...this.users, { nickname, isOnline }];
    }
    this.userListeners.forEach(l => l([...this.users]));
  }

  getUsers() { return this.users; }

  // ─── Subscribe ────────────────────────────────────────────

  onMessages(l: Listener<Map<string, Message[]>>) {
    this.msgListeners.add(l);
    return () => this.msgListeners.delete(l);
  }

  onUsers(l: Listener<ChatUser[]>) {
    this.userListeners.add(l);
    l(this.users);
    return () => this.userListeners.delete(l);
  }

  clear() {
    this.conversations.clear();
    this.users = [];
  }
}

export default new ChatStore();