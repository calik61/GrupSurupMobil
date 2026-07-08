import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ChatService from '../services/ChatService';
import ChatStore from '../store/ChatStore';
import { ChatUser } from '../types';

interface Props {
  myNickname: string;
  onSelectUser: (nickname: string) => void;
  onLogout: () => void;
}

export const UserListScreen = ({ myNickname, onSelectUser, onLogout }: Props) => {
  const insets = useSafeAreaInsets();
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [status, setStatus] = useState(ChatService.getStatus());
  const [, forceRerender] = useState(0);

  useEffect(() => {
    const unsubUsers  = ChatStore.onUsers(setUsers);
    const unsubStatus = ChatService.onStatusChange(setStatus);

    const unsubMsg = ChatService.onMessage((msg) => {
      const partner = msg.isMine ? '' : msg.from;
      if (partner) ChatStore.addMessage(partner, msg);
    });

    const unsubMessages = ChatStore.onMessages(() => {
      forceRerender(n => n + 1);
    });

    const unsubUserList = ChatService.onUserList((users) => {
      ChatStore.setUsers(users);
    });

    const unsubJoin = ChatService.onUserJoined((n) => ChatStore.setUserOnline(n, true));
    const unsubLeft = ChatService.onUserLeft((n) => ChatStore.setUserOnline(n, false));

    return () => {
      unsubUsers(); unsubStatus(); unsubMsg();
      unsubMessages(); unsubUserList(); unsubJoin(); unsubLeft();
    };
  }, []);

  const confirmLogout = () => {
    Alert.alert('Çıkış', 'Çıkmak istediğine emin misin?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Çıkış', style: 'destructive', onPress: async () => {
        await ChatService.disconnect();
        ChatStore.clear();
        onLogout();
      }},
    ]);
  };

  const otherUsers = users
    .filter(u => u && u.nickname && u.nickname !== myNickname)
    .sort((a, b) => Number(b.isOnline) - Number(a.isOnline));

  const renderUser = ({ item }: { item: ChatUser }) => {
    if (!item || !item.nickname) return null;

    const unread = ChatStore.getUnreadCount(item.nickname);
    return (
      <TouchableOpacity
        style={styles.userRow}
        onPress={() => onSelectUser(item.nickname)}
        activeOpacity={0.7}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.nickname[0].toUpperCase()}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{item.nickname}</Text>
          <Text style={[styles.userStatus, !item.isOnline && styles.userStatusOffline]}>
            {item.isOnline ? '🟢 Çevrimiçi' : '⚪ Çevrimdışı'}
          </Text>
        </View>
        {unread > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unread}</Text>
          </View>
        )}
        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.root}>

      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <View>
          <Text style={styles.title}>Sohbetler</Text>
          <Text style={styles.subtitle}>@{myNickname}</Text>
        </View>
        <View style={styles.headerRight}>
          <View style={[styles.statusDot,
            status === 'connected' ? styles.dotGreen :
            status === 'connecting' ? styles.dotYellow : styles.dotRed
          ]} />
          <TouchableOpacity onPress={confirmLogout} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>Çıkış</Text>
          </TouchableOpacity>
        </View>
      </View>

      {otherUsers.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>👤</Text>
          <Text style={styles.emptyText}>Henüz kimse yok</Text>
          <Text style={styles.emptyHint}>
            Başka biri kayıt olduğunda burada görünecek.
          </Text>
        </View>
      ) : (
        <FlatList
          data={otherUsers}
          keyExtractor={item => item.nickname}
          renderItem={renderUser}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F0EFFF' },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingBottom: 16,
    backgroundColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  title:    { fontSize: 24, fontWeight: '800', color: '#1A1A2E' },
  subtitle: { fontSize: 13, color: '#6C63FF', fontWeight: '600', marginTop: 2 },
  headerRight:  { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusDot:    { width: 10, height: 10, borderRadius: 5 },
  dotGreen:     { backgroundColor: '#10B981' },
  dotYellow:    { backgroundColor: '#F59E0B' },
  dotRed:       { backgroundColor: '#EF4444' },
  logoutBtn:    { backgroundColor: '#FEE2E2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  logoutText:   { color: '#EF4444', fontWeight: '700', fontSize: 13 },

  list: { padding: 16, gap: 10 },

  userRow: {
    backgroundColor: '#fff', borderRadius: 16, padding: 14,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: '#6C63FF', justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  userInfo:   { flex: 1 },
  userName:   { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
  userStatus: { fontSize: 12, color: '#10B981', marginTop: 2 },
  userStatusOffline: { color: '#9CA3AF' },
  badge: {
    backgroundColor: '#6C63FF', borderRadius: 12,
    minWidth: 22, height: 22, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 6, marginRight: 6,
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  arrow:     { fontSize: 22, color: '#D1D5DB' },

  empty:     { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 17, fontWeight: '700', color: '#374151', marginBottom: 6 },
  emptyHint: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', paddingHorizontal: 40 },
});