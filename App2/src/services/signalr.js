import {
  HubConnectionBuilder,
  HttpTransportType,
  LogLevel,
} from '@microsoft/signalr';

// Kendi SignalR hub adresinizi buraya yazın (örn: https://api.domain.com/hubs/data)
const HUB_URL = 'http://193.111.78.161:1453';

// Bearer token (Device/Set çağrısında kullanılanla aynı token)
const BEARER_TOKEN =
  'UL_TBo93ji_XXq7_3c279URRbrLepNfwUdYsbKeJMPOys55sAazrwnn9qCZUkbhd';

let connection = null;

/**
 * SignalR bağlantısını kurar ve başlatır
 */
export const connectSignalR = () => {
  if (connection) {
    return connection;
  }

  connection = new HubConnectionBuilder()
    .withUrl(HUB_URL, {
      accessTokenFactory: () => BEARER_TOKEN,
      transport: HttpTransportType.WebSockets,
      skipNegotiation: true, // sadece WebSocket kullanılacaksa true, negotiate isteniyorsa kaldırın
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 15000])
    .configureLogging(LogLevel.Information)
    .build();

  connection
    .start()
    .then(() => console.log('SignalR bağlandı'))
    .catch((err) => console.log('SignalR bağlantı hatası:', err));

  return connection;
};

/**
 * Hub tarafından invoke edilen bir metodu (event) dinler
 * Backend örn: hubContext.Clients.All.SendAsync("ReceiveData", payload);
 * -> eventName = "ReceiveData"
 */
export const subscribeToHubEvent = (eventName, callback) => {
  if (!connection) return () => {};
  connection.on(eventName, callback);
  return () => connection.off(eventName, callback);
};

/**
 * Bağlantı durum değişikliklerini dinlemek için (bağlandı/koptu/yeniden bağlanıyor)
 */
export const onConnectionStateChange = ({ onReconnecting, onReconnected, onClose }) => {
  if (!connection) return;
  if (onReconnecting) connection.onreconnecting(onReconnecting);
  if (onReconnected) connection.onreconnected(onReconnected);
  if (onClose) connection.onclose(onClose);
};

export const disconnectSignalR = () => {
  if (connection) {
    connection.stop();
    connection = null;
  }
};

export const getConnectionState = () => connection?.state;

export default {
  connectSignalR,
  subscribeToHubEvent,
  onConnectionStateChange,
  disconnectSignalR,
  getConnectionState,
};
