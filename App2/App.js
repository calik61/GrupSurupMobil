import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  StyleSheet,
  StatusBar,
} from 'react-native';

import { registerFcmToken, listenTokenRefresh } from './src/services/notifications';

import {
  connectSignalR,
  subscribeToHubEvent,
  onConnectionStateChange,
  disconnectSignalR,
} from './src/services/signalr';

// Backend'in SignalR hub üzerinden gönderdiği event/method adı.
// Backend örn: hubContext.Clients.All.SendAsync("ReceiveData", payload);
const HUB_EVENT_NAME = 'ReceiveData';

export default function App() {
  const [messages, setMessages] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('Bağlanıyor...');
  const unsubscribeRefreshRef = useRef(null);
  const unsubscribeEventRef = useRef(null);

  const addIncomingMessage = useCallback((data) => {
    setMessages((prev) => [
      {
        id: `${Date.now()}-${Math.random()}`,
        receivedAt: new Date().toLocaleTimeString(),
        payload: data,
      },
      ...prev,
    ]);
  }, []);

  useEffect(() => {
    // 1) FCM token al ve backend'e gönder (Device/Set)
    (async () => {
      await registerFcmToken();
    })();
    unsubscribeRefreshRef.current = listenTokenRefresh();

    // 2) SignalR bağlantısını başlat
    connectSignalR();

    onConnectionStateChange({
      onReconnecting: () => setConnectionStatus('Yeniden bağlanıyor...'),
      onReconnected: () => setConnectionStatus('Bağlandı ✅'),
      onClose: () => setConnectionStatus('Bağlantı koptu ❌'),
    });

    // Bağlantı kurulduğunda status güncellemek için küçük bir gecikme ile kontrol
    const checkTimer = setTimeout(() => {
      setConnectionStatus('Bağlandı ✅');
    }, 1500);

    // 3) Hub event'ini dinle, gelen veriyi listeye ekle
    unsubscribeEventRef.current = subscribeToHubEvent(HUB_EVENT_NAME, (data) => {
      addIncomingMessage(data);
    });

    return () => {
      clearTimeout(checkTimer);
      unsubscribeRefreshRef.current && unsubscribeRefreshRef.current();
      unsubscribeEventRef.current && unsubscribeEventRef.current();
      disconnectSignalR();
    };
  }, [addIncomingMessage]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.title}>SignalR + FCM Örneği</Text>
        <Text style={styles.status}>{connectionStatus}</Text>
      </View>

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.empty}>Henüz veri gelmedi...</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardMeta}>{item.receivedAt}</Text>
            <Text style={styles.cardBody}>
              {JSON.stringify(item.payload, null, 2)}
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f7' },
  header: {
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ddd',
    backgroundColor: '#fff',
  },
  title: { fontSize: 18, fontWeight: '700', color: '#111' },
  status: { marginTop: 4, fontSize: 13, color: '#555' },
  listContent: { padding: 12 },
  empty: { textAlign: 'center', marginTop: 40, color: '#888' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardMeta: { fontSize: 12, color: '#999', marginBottom: 6 },
  cardBody: { fontFamily: 'Courier', fontSize: 12, color: '#222' },
});
