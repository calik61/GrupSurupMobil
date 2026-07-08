import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, Alert,
} from 'react-native';
import { registerUser } from '../services/AuthService';

interface Props {
  onRegistered: () => void;
  onGoLogin: () => void;
}

export const RegisterScreen = ({ onRegistered, onGoLogin }: Props) => {
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const name = nickname.trim();

    if (!name) {
      Alert.alert('Hata', 'Lütfen bir nickname gir.');
      return;
    }
    if (name.length < 2) {
      Alert.alert('Hata', 'Nickname en az 2 karakter olmalı.');
      return;
    }
    if (!password || password.length < 4) {
      Alert.alert('Hata', 'Şifre en az 4 karakter olmalı.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Hata', 'Şifreler eşleşmiyor.');
      return;
    }

    setLoading(true);
    try {
      const result = await registerUser(name, password);
      if (!result.success) {
        Alert.alert('Kayıt Hatası', result.message);
        return;
      }

      Alert.alert('Başarılı', 'Kayıt tamamlandı, şimdi giriş yapabilirsin.');
      onRegistered();
    } catch (e) {
      Alert.alert('Kayıt Hatası', 'Sunucuya ulaşılamadı. Tekrar dene.');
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

        <Text style={styles.logo}>📝</Text>
        <Text style={styles.title}>Kayıt Ol</Text>
        <Text style={styles.subtitle}>Yeni bir hesap oluştur</Text>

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
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          returnKeyType="next"
          editable={!loading}
        />

        <TextInput
          style={styles.input}
          placeholder="Şifre (tekrar)…"
          placeholderTextColor="#9CA3AF"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          onSubmitEditing={handleRegister}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          returnKeyType="go"
          editable={!loading}
        />

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleRegister}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Kayıt Ol →</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity onPress={onGoLogin} disabled={loading} style={styles.linkBtn}>
          <Text style={styles.linkText}>Zaten hesabın var mı? Giriş Yap</Text>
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