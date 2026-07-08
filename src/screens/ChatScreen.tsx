import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ChatService from '../services/ChatService';
import ChatStore from '../store/ChatStore';
import { Message } from '../types';

interface Props {
  myNickname: string;
  partnerNickname: string;
  onBack: () => void;
}

export const ChatScreen = ({ myNickname, partnerNickname, onBack }: Props) => {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>(
    ChatStore.getMessages(partnerNickname)
  );
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const flatRef = useRef<FlatList>(null);

  useEffect(() => {
    const unsub = ChatService.onMessage((msg) => {
      const partner = msg.isMine ? partnerNickname : msg.from;
      if (msg.from === partnerNickname || msg.isMine) {
        ChatStore.addMessage(partner, msg);
        setMessages(ChatStore.getMessages(partnerNickname));
        setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100);
      }
    });

    return () => unsub();
  }, [partnerNickname]);

  const sendMessage = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setText('');

    try {
      await ChatService.sendMessage(partnerNickname, trimmed);
    } catch {
      setText(trimmed);
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View style={[styles.bubble, item.isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
      {!item.isMine && (
        <Text style={styles.bubbleFrom}>{item.from}</Text>
      )}
      <Text style={[styles.bubbleText, item.isMine && styles.bubbleTextMine]}>
        {item.message}
      </Text>
      <Text style={[styles.bubbleTime, item.isMine && styles.bubbleTimeMine]}>
        {item.sentAt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
      </Text>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >

      {/* Header — status bar yüksekliği kadar üstten boşluk */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerAvatar}>
          <Text style={styles.headerAvatarText}>
            {partnerNickname[0].toUpperCase()}
          </Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{partnerNickname}</Text>
          <Text style={styles.headerStatus}>🟢 Çevrimiçi</Text>
        </View>
      </View>

      {/* Mesajlar */}
      <FlatList
        ref={flatRef}
        data={messages}
        keyExtractor={item => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => flatRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Text style={styles.emptyChatIcon}>👋</Text>
            <Text style={styles.emptyChatText}>
              {partnerNickname} ile sohbet başlat!
            </Text>
          </View>
        }
      />

      {/* Input — alt navigation bar yüksekliği kadar alttan boşluk */}
      <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          style={styles.input}
          placeholder="Mesaj yaz…"
          placeholderTextColor="#9CA3AF"
          value={text}
          onChangeText={setText}
          onSubmitEditing={sendMessage}
          returnKeyType="send"
          multiline
          maxLength={500}
          editable={!sending}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
          onPress={sendMessage}
          disabled={!text.trim() || sending}
          activeOpacity={0.8}
        >
          <Text style={styles.sendIcon}>➤</Text>
        </TouchableOpacity>
      </View>

    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F0EFFF' },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingBottom: 12,
    backgroundColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  backBtn:          { padding: 8, marginRight: 4 },
  backIcon:         { fontSize: 32, color: '#6C63FF', lineHeight: 32 },
  headerAvatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#6C63FF', justifyContent: 'center', alignItems: 'center',
    marginRight: 10,
  },
  headerAvatarText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  headerInfo:       { flex: 1 },
  headerName:       { fontSize: 17, fontWeight: '700', color: '#1A1A2E' },
  headerStatus:     { fontSize: 12, color: '#10B981', marginTop: 1 },

  messageList: { padding: 16, gap: 8, flexGrow: 1 },

  bubble: {
    maxWidth: '75%', borderRadius: 18, padding: 12,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  bubbleMine: {
    alignSelf: 'flex-end', backgroundColor: '#6C63FF',
    borderBottomRightRadius: 4,
  },
  bubbleTheirs: {
    alignSelf: 'flex-start', backgroundColor: '#fff',
    borderBottomLeftRadius: 4,
  },
  bubbleFrom:     { fontSize: 11, color: '#6C63FF', fontWeight: '700', marginBottom: 3 },
  bubbleText:     { fontSize: 15, color: '#1A1A2E', lineHeight: 20 },
  bubbleTextMine: { color: '#fff' },
  bubbleTime:     { fontSize: 10, color: '#9CA3AF', marginTop: 4, textAlign: 'right' },
  bubbleTimeMine: { color: 'rgba(255,255,255,0.7)' },

  emptyChat:     { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 },
  emptyChatIcon: { fontSize: 40, marginBottom: 10 },
  emptyChatText: { fontSize: 15, color: '#9CA3AF', textAlign: 'center' },

  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: 12, paddingTop: 10,
    backgroundColor: '#fff', gap: 8,
    borderTopWidth: 1, borderTopColor: '#F3F4F6',
  },
  input: {
    flex: 1, minHeight: 44, maxHeight: 120,
    backgroundColor: '#F3F4F6', borderRadius: 22,
    paddingHorizontal: 16, paddingVertical: 10,
    fontSize: 15, color: '#1A1A2E',
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#6C63FF', justifyContent: 'center', alignItems: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#C4C1F5' },
  sendIcon: { color: '#fff', fontSize: 16 },
});