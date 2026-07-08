// import React from 'react';
// import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
// import { HomeScreen } from './src/screens/HomeScreen';
// import NotificationService from './src/services/NotificationService';

// // ⚠️ Modül seviyesinde — burası background handler için zorunlu
// NotificationService.setupBackgroundFCMHandler();

// const App = () => (
//   <SafeAreaView style={styles.root}>
//     <StatusBar barStyle="dark-content" backgroundColor="#F0EFFF" />
//     <HomeScreen />
//   </SafeAreaView>
// );

// const styles = StyleSheet.create({
//   root: { flex: 1, backgroundColor: '#F0EFFF' },
// });

// export default App;

import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LoginScreen }    from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { UserListScreen } from './src/screens/UserListScreen';
import { ChatScreen }     from './src/screens/ChatScreen';
import NotificationService from './src/services/NotificationService';
import ChatService from './src/services/ChatService';
import { loginUser } from './src/services/AuthService';

// Background FCM handler — modül seviyesinde
NotificationService.setupBackgroundFCMHandler();

const NICKNAME_KEY = 'saved_nickname';
const PASSWORD_KEY = 'saved_password';

type Screen = 'login' | 'register' | 'userList' | 'chat';

const App = () => {
  const [screen, setScreen]           = useState<Screen>('login');
  const [myNickname, setMyNickname]   = useState('');
  const [chatPartner, setChatPartner] = useState('');
  const [checkingSaved, setCheckingSaved] = useState(true);

  // ─── Uygulama açılışında kayıtlı oturum var mı kontrol et ──
  useEffect(() => {
    (async () => {
      try {
        const savedNick = await AsyncStorage.getItem(NICKNAME_KEY);
        const savedPass = await AsyncStorage.getItem(PASSWORD_KEY);

        if (savedNick && savedPass) {
          const result = await loginUser(savedNick, savedPass);
          if (result.success) {
            await ChatService.connect(savedNick);
            setMyNickname(savedNick);
            setScreen('userList');
          } else {
            await AsyncStorage.removeItem(NICKNAME_KEY);
            await AsyncStorage.removeItem(PASSWORD_KEY);
          }
        }
      } catch (e) {
        console.error('Otomatik giriş hatası:', e);
      } finally {
        setCheckingSaved(false);
      }
    })();
  }, []);

  const handleLogin = (nickname: string) => {
    setMyNickname(nickname);
    setScreen('userList');
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem(NICKNAME_KEY);
    await AsyncStorage.removeItem(PASSWORD_KEY);
    setMyNickname('');
    setScreen('login');
  };

  const handleSelectUser = (nickname: string) => {
    setChatPartner(nickname);
    setScreen('chat');
  };

  if (checkingSaved) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.root}>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#6C63FF" />
            <Text style={styles.loadingText}>Giriş kontrol ediliyor…</Text>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        {screen === 'login' && (
          <LoginScreen
            onLogin={handleLogin}
            onGoRegister={() => setScreen('register')}
          />
        )}
        {screen === 'register' && (
          <RegisterScreen
            onRegistered={() => setScreen('login')}
            onGoLogin={() => setScreen('login')}
          />
        )}
        {screen === 'userList' && (
          <UserListScreen
            myNickname={myNickname}
            onSelectUser={handleSelectUser}
            onLogout={handleLogout}
          />
        )}
        {screen === 'chat' && (
          <ChatScreen
            myNickname={myNickname}
            partnerNickname={chatPartner}
            onBack={() => setScreen('userList')}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F0EFFF' },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#6C63FF', fontSize: 15 },
});

export default App;