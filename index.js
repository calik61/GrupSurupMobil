/**
 * @format
 */
import 'react-native-url-polyfill/auto';  // ← EN ÜSTE, ilk satır olmalı
import { AppRegistry } from 'react-native';
import App from './App';
// import App from './App2/App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
