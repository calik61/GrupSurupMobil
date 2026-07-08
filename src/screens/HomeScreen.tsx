import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Clipboard, Alert, FlatList,
} from 'react-native';
import { useNotification } from '../hooks/useNotification';
import { useSocket } from '../hooks/useSocket';
import { useNotificationStore } from '../hooks/useNotificationStore';
import { AppNotification, SocketStatus } from '../types';

// ─── Socket Durum Rozeti ──────────────────────────────────────────────────────

const STATUS_CONFIG: Record<SocketStatus, { color: string; bg: string; label: string; dot: string }> = {
  idle:         { color: '#6B7280', bg: '#F3F4F6', label: 'Bekliyor',    dot: '⚪' },
  connecting:   { color: '#D97706', bg: '#FEF3C7', label: 'Bağlanıyor…', dot: '🟡' },
  connected:    { color: '#059669', bg: '#D1FAE5', label: 'Bağlı',       dot: '🟢' },
  disconnected: { color: '#DC2626', bg: '#FEE2E2', label: 'Bağlı Değil', dot: '🔴' },
  error:        { color: '#7C3AED', bg: '#EDE9FE', label: 'Hata',        dot: '🟣' },
};

const SocketBadge = ({ status }: { status: SocketStatus }) => {
  const cfg = STATUS_CONFIG[status];
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>
        {cfg.dot}  WebSocket — {cfg.label}
      </Text>
    </View>
  );
};

// ─── Bildirim Satırı ─────────────────────────────────────────────────────────

const NotifRow = ({
  item,
  onPress,
}: {
  item: AppNotification;
  onPress: (id: string) => void;
}) => (
  <TouchableOpacity
    style={[styles.notifRow, item.read && styles.notifRowRead]}
    onPress={() => onPress(item.id)}
    activeOpacity={0.7}
  >
    <View style={styles.notifLeft}>
      <Text style={styles.notifIcon}>
        {item.source === 'socket' ? '🔌' : '☁️'}
      </Text>
    </View>
    <View style={styles.notifBody}>
      <Text style={[styles.notifTitle, item.read && styles.textMuted]}>
        {item.title}
      </Text>
      <Text style={[styles.notifDesc, item.read && styles.textMuted]} numberOfLines={2}>
        {item.body}
      </Text>
      <Text style={styles.notifMeta}>
        {item.source === 'socket' ? 'WebSocket' : 'FCM'} •{' '}
        {item.receivedAt.toLocaleTimeString('tr-TR')}
      </Text>
    </View>
    {!item.read && <View style={styles.unreadDot} />}
  </TouchableOpacity>
);

// ─── Ana Ekran ────────────────────────────────────────────────────────────────

export const HomeScreen = () => {
  const { fcmToken, permissionGranted, loading } = useNotification();
  const { status } = useSocket();
  const { notifications, unreadCount, markAllRead, markRead, clear } =
    useNotificationStore();

  const copyToken = () => {
    if (fcmToken) {
      Clipboard.setString(fcmToken);
      Alert.alert('Kopyalandı', 'FCM token panoya kopyalandı.');
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6C63FF" />
        <Text style={styles.loadingText}>Servisler başlatılıyor…</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* ── Başlık ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>🔔 Bildirim Merkezi</Text>
          <Text style={styles.subtitle}>FCM + WebSocket</Text>
        </View>
        {unreadCount > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{unreadCount}</Text>
          </View>
        )}
      </View>

      {/* ── Durum Kartları ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statusRow}
      >
        {/* FCM izin */}
        <View style={[styles.statusCard, permissionGranted ? styles.cardGreen : styles.cardRed]}>
          <Text style={styles.statusIcon}>{permissionGranted ? '✅' : '❌'}</Text>
          <Text style={styles.statusLabel}>FCM İzni</Text>
          <Text style={styles.statusValue}>{permissionGranted ? 'Verildi' : 'Reddedildi'}</Text>
        </View>

        {/* Socket durumu */}
        <View style={[styles.statusCard, styles.cardBlue]}>
          <Text style={styles.statusIcon}>{STATUS_CONFIG[status].dot}</Text>
          <Text style={styles.statusLabel}>WebSocket</Text>
          <Text style={styles.statusValue}>{STATUS_CONFIG[status].label}</Text>
        </View>

        {/* Token */}
        <View style={[styles.statusCard, styles.cardPurple]}>
          <Text style={styles.statusIcon}>{fcmToken ? '🔑' : '⏳'}</Text>
          <Text style={styles.statusLabel}>FCM Token</Text>
          <Text style={styles.statusValue}>{fcmToken ? 'Alındı ✓' : 'Bekleniyor'}</Text>
        </View>
      </ScrollView>

      {/* ── Token ── */}
      {fcmToken && (
        <TouchableOpacity style={styles.tokenCard} onPress={copyToken}>
          <Text style={styles.tokenText} numberOfLines={2}>
            {fcmToken.slice(0, 60)}…
          </Text>
          <Text style={styles.tokenCopy}>📋 Kopyala</Text>
        </TouchableOpacity>
      )}

      {/* ── Bildirim Listesi Başlığı ── */}
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>
          Gelen Bildirimler{unreadCount > 0 ? ` (${unreadCount} okunmadı)` : ''}
        </Text>
        <View style={styles.listActions}>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={markAllRead} style={styles.actionBtn}>
              <Text style={styles.actionBtnText}>Tümünü Oku</Text>
            </TouchableOpacity>
          )}
          {notifications.length > 0 && (
            <TouchableOpacity
              onPress={() => Alert.alert('Temizle', 'Tüm bildirimler silinsin mi?', [
                { text: 'Vazgeç', style: 'cancel' },
                { text: 'Sil', style: 'destructive', onPress: clear },
              ])}
              style={[styles.actionBtn, styles.actionBtnDanger]}
            >
              <Text style={[styles.actionBtnText, { color: '#EF4444' }]}>Temizle</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Liste ── */}
      {notifications.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🔕</Text>
          <Text style={styles.emptyText}>Henüz bildirim yok</Text>
          <Text style={styles.emptyHint}>
            FCM veya WebSocket'ten ilk bildirim geldiğinde burada görünecek.
          </Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NotifRow item={item} onPress={markRead} />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

// ─── Stiller ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F0EFFF' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0EFFF' },
  loadingText: { marginTop: 12, color: '#6C63FF', fontSize: 15 },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12,
  },
  title: { fontSize: 24, fontWeight: '800', color: '#1A1A2E' },
  subtitle: { fontSize: 13, color: '#6C63FF', marginTop: 2, fontWeight: '600' },
  countBadge: {
    backgroundColor: '#6C63FF', borderRadius: 20,
    minWidth: 32, height: 32, justifyContent: 'center', alignItems: 'center',
  },
  countText: { color: '#fff', fontWeight: '800', fontSize: 14 },

  statusRow: { paddingHorizontal: 16, paddingBottom: 12, gap: 10 },
  statusCard: {
    borderRadius: 16, padding: 14, minWidth: 110,
    alignItems: 'center', gap: 4,
  },
  cardGreen:  { backgroundColor: '#D1FAE5' },
  cardRed:    { backgroundColor: '#FEE2E2' },
  cardBlue:   { backgroundColor: '#DBEAFE' },
  cardPurple: { backgroundColor: '#EDE9FE' },
  statusIcon: { fontSize: 22 },
  statusLabel: { fontSize: 11, color: '#6B7280', fontWeight: '600' },
  statusValue: { fontSize: 13, fontWeight: '700', color: '#1A1A2E' },

  badge: { margin: 16, borderRadius: 10, padding: 10, alignSelf: 'flex-start' },
  badgeText: { fontSize: 13, fontWeight: '700' },

  tokenCard: {
    marginHorizontal: 16, marginBottom: 12, backgroundColor: '#fff',
    borderRadius: 12, padding: 12, flexDirection: 'row',
    alignItems: 'center', gap: 10,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  tokenText: { flex: 1, fontSize: 11, color: '#374151', fontFamily: 'monospace' },
  tokenCopy: { fontSize: 13, color: '#6C63FF', fontWeight: '600' },

  listHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 16, marginBottom: 8,
  },
  listTitle: { fontSize: 15, fontWeight: '700', color: '#1A1A2E' },
  listActions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    backgroundColor: '#EDE9FE', paddingHorizontal: 10,
    paddingVertical: 5, borderRadius: 8,
  },
  actionBtnDanger: { backgroundColor: '#FEE2E2' },
  actionBtnText: { fontSize: 12, fontWeight: '600', color: '#6C63FF' },

  list: { paddingHorizontal: 16, paddingBottom: 24 },

  notifRow: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  notifRowRead: { opacity: 0.65 },
  notifLeft: { marginRight: 12 },
  notifIcon: { fontSize: 22 },
  notifBody: { flex: 1 },
  notifTitle: { fontSize: 14, fontWeight: '700', color: '#1A1A2E', marginBottom: 2 },
  notifDesc: { fontSize: 13, color: '#4B5563', lineHeight: 18 },
  notifMeta: { fontSize: 11, color: '#9CA3AF', marginTop: 4 },
  unreadDot: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: '#6C63FF', marginTop: 4,
  },

  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 17, fontWeight: '700', color: '#374151', marginBottom: 6 },
  emptyHint: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', paddingHorizontal: 40 },
  textMuted: { color: '#9CA3AF' },
});