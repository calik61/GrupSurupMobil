import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ChatService from '../services/ChatService';
import { loginUser } from '../services/AuthService';
import NotificationService from '../services/NotificationService';

interface Props {
  onLogin: (nickname: string) => void;
  onGoRegister: () => void;
}

const NICKNAME_KEY = 'saved_nickname';
const PASSWORD_KEY = 'saved_password';

export const LoginScreen = ({ onLogin, onGoRegister }: Props) => {
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const name = nickname.trim();
    const pass = password;

    if (!name) {
      Alert.alert('Hata', 'Lütfen bir nickname gir.');
      return;
    }
    if (name.length < 2) {
      Alert.alert('Hata', 'Nickname en az 2 karakter olmalı.');
      return;
    }
    if (!pass) {
      Alert.alert('Hata', 'Lütfen şifreni gir.');
      return;
    }

    setLoading(true);
    try {
      const result = await loginUser(name, pass);
      if (!result.success) {
        Alert.alert('Giriş Hatası', result.message);
        return;
      }

      await ChatService.connect(name);

      const granted = await NotificationService.requestPermission();
      console.log('🔔 Bildirim izni:', granted);
      if (granted) {
        await NotificationService.createNotifeeChannel();
        await NotificationService.getAndRegisterToken(name);
      }

      await AsyncStorage.setItem(NICKNAME_KEY, name);
      await AsyncStorage.setItem(PASSWORD_KEY, pass);

      onLogin(name);
    } catch (e: any) {
      const msg = e?.message?.includes('kullanımda') || e?.message?.includes('bulunamadı')
        ? e.message
        : 'Sunucuya bağlanılamadı. Tekrar dene.';
      Alert.alert('Giriş Hatası', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card}>

        <Text style={styles.logo}>💬</Text>
        <Text style={styles.title}>ChatApp</Text>
        <Text style={styles.subtitle}>Giriş yapmak için nickname ve şifreni gir</Text>

        <TextInput
          style={styles.input}
          placeholder="Nickname yaz…"
          placeholderTextColor="#9CA3AF"
          value={nickname}
          onChangeText={setNickname}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
          returnKeyType="next"
          editable={!loading}
        />

        <TextInput
          style={styles.input}
          placeholder="Şifre…"
          placeholderTextColor="#9CA3AF"
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={handleLogin}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          returnKeyType="go"
          editable={!loading}
        />

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Giriş Yap →</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity onPress={onGoRegister} disabled={loading} style={styles.linkBtn}>
          <Text style={styles.linkText}>Hesabın yok mu? Kayıt Ol</Text>
        </TouchableOpacity>

      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1, backgroundColor: '#F0EFFF',
    justifyContent: 'center', alignItems: 'center',
  },
  card: {
    width: '85%', backgroundColor: '#fff',
    borderRadius: 24, padding: 32, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 16, elevation: 5,
  },
  logo:     { fontSize: 56, marginBottom: 12 },
  title:    { fontSize: 28, fontWeight: '800', color: '#1A1A2E', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#6B7280', marginBottom: 28, textAlign: 'center' },
  input: {
    width: '100%', height: 52, backgroundColor: '#F3F4F6',
    borderRadius: 14, paddingHorizontal: 16, fontSize: 16,
    color: '#1A1A2E', marginBottom: 16,
    borderWidth: 2, borderColor: 'transparent',
  },
  btn: {
    width: '100%', height: 52, backgroundColor: '#6C63FF',
    borderRadius: 14, justifyContent: 'center', alignItems: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  linkBtn: { marginTop: 16 },
  linkText: { color: '#6C63FF', fontSize: 13, fontWeight: '600' },
});