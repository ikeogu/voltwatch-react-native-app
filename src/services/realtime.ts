// src/services/realtime.ts
/**
 * Real-time WebSocket service using Laravel Reverb + Pusher protocol
 * Connects to the VoltWatch backend WebSocket server for live IoT data
 * and instant alert delivery.
 *
 * Install: npm install @pusher/pusher-websocket-react-native
 */
import Pusher from '@pusher/pusher-websocket-react-native';
import { store } from '../store';

let pusherInstance: Pusher | null = null;

export async function connectRealtime(userId: number): Promise<void> {
  if (pusherInstance) return; // already connected

  const pusher = Pusher.getInstance();

  await pusher.init({
    apiKey: process.env.EXPO_PUBLIC_REVERB_APP_KEY ?? '',
    cluster: 'mt1', // Reverb doesn't use clusters but this field is required
    wsHost: process.env.EXPO_PUBLIC_REVERB_HOST ?? 'localhost',
    wsPort: parseInt(process.env.EXPO_PUBLIC_REVERB_PORT ?? '8080'),
    wssPort: parseInt(process.env.EXPO_PUBLIC_REVERB_PORT ?? '443'),
    forceTLS: process.env.EXPO_PUBLIC_REVERB_SCHEME === 'https',
    enabledTransports: ['ws', 'wss'],
    authEndpoint: `${process.env.EXPO_PUBLIC_API_URL}/broadcasting/auth`,
  });

  await pusher.connect();

  // Subscribe to private user channel
  const channel = await pusher.subscribe({
    channelName: `private-voltwatch.user.${userId}`,
    onSubscriptionSucceeded: () => console.log('[Reverb] Subscribed to user channel'),
    onEvent: (event: any) => {
      const { eventName, data } = event;
      const parsed = typeof data === 'string' ? JSON.parse(data) : data;

      switch (eventName) {
        case 'IoTReadingReceived':
          // Update live data in Redux
          // store.dispatch(updateLiveData(parsed));
          break;

        case 'UnitsCriticallyLow':
          // Show local notification
          // showLocalAlert(parsed.title, parsed.message);
          break;

        case 'AlertFired':
          // Increment notification badge
          // store.dispatch(incrementUnreadCount());
          break;
      }
    },
  });

  pusherInstance = pusher;
}

export function disconnectRealtime(): void {
  pusherInstance?.disconnect();
  pusherInstance = null;
}
