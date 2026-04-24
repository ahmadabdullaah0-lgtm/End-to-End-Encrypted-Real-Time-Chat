import { Client } from '@stomp/stompjs';

function getDefaultWebSocketBaseUrl() {
  if (typeof window === 'undefined') {
    return 'ws://localhost:8080/ws';
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.hostname}:8080/ws`;
}

const DEFAULT_WS_BASE_URL = import.meta.env.VITE_WS_BASE_URL ?? getDefaultWebSocketBaseUrl();

function normalizeWebSocketUrl(url) {
  if (url.startsWith('http://')) {
    return url.replace('http://', 'ws://');
  }

  if (url.startsWith('https://')) {
    return url.replace('https://', 'wss://');
  }

  return url;
}

export default class ChatSocketClient {
  constructor() {
    this.client = null;
  }

  connect({ token, onMessage, onError }) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const client = new Client({
        brokerURL: normalizeWebSocketUrl(DEFAULT_WS_BASE_URL),
        connectHeaders: {
          Authorization: `Bearer ${token}`
        },
        reconnectDelay: 5000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        debug: () => {}
      });

      client.onConnect = () => {
        client.subscribe('/user/queue/messages', (frame) => {
          onMessage(JSON.parse(frame.body));
        });
        client.publish({
          destination: '/app/chat.sync',
          body: '{}'
        });
        this.client = client;
        settled = true;
        resolve();
      };

      client.onStompError = (frame) => {
        const message = frame.headers.message || 'STOMP broker reported an error';
        onError?.(message);
        if (!settled) {
          settled = true;
          reject(new Error(message));
        }
      };

      client.onWebSocketError = () => {
        const message = 'Unable to establish the WebSocket connection';
        onError?.(message);
        if (!settled) {
          settled = true;
          reject(new Error(message));
        }
      };

      client.onWebSocketClose = (event) => {
        if (!event.wasClean) {
          onError?.('The WebSocket connection closed unexpectedly');
        }
      };

      client.activate();
    });
  }

  sendMessage(payload) {
    if (!this.client?.connected) {
      throw new Error('The chat socket is not connected');
    }

    this.client.publish({
      destination: '/app/chat.send',
      body: JSON.stringify(payload)
    });
  }

  disconnect() {
    if (!this.client) {
      return Promise.resolve();
    }

    const activeClient = this.client;
    this.client = null;
    return activeClient.deactivate();
  }
}
