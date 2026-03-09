import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { Provider } from 'react-redux';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as Font from 'expo-font';
import Toast from 'react-native-toast-message';
import { store } from '../../src/store';
import { loadCurrentUser } from '../../src/store/slices/authSlice';
import { Colors } from '../../src/constants/theme';
import { View } from 'react-native';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        await Font.loadAsync({
          'Syne_700Bold': require('../node_modules/@expo-google-fonts/syne/Syne_700Bold.ttf'),
          'Syne_800ExtraBold': require('../node_modules/@expo-google-fonts/syne/Syne_800ExtraBold.ttf'),
          'DMSans_400Regular': require('../node_modules/@expo-google-fonts/dm-sans/DMSans_400Regular.ttf'),
          'DMSans_500Medium': require('../node_modules/@expo-google-fonts/dm-sans/DMSans_500Medium.ttf'),
          'DMSans_700Bold': require('../node_modules/@expo-google-fonts/dm-sans/DMSans_700Bold.ttf'),
        });
      } catch (e) {
        console.warn('Font loading error:', e);
      } finally {
        setFontsLoaded(true);
        await SplashScreen.hideAsync();
      }
    }
    prepare();

    const restoreSession = async () => {
      try {
        const SecureStore = await import('expo-secure-store');
        const token = await SecureStore.getItemAsync('voltwatch_token');
        if (token) store.dispatch(loadCurrentUser());
      } catch (e) {
        console.warn('Session restore error:', e);
      }
    };
    restoreSession();
  }, []);

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: Colors.bg }} />;
  }

  return (
    <Provider store={store}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <StatusBar style="light" />
          <Stack screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.bg },
            animation: 'slide_from_right',
          }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(onboarding)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="subscription" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="appliances" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="iot" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          </Stack>
          <Toast />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Provider>
  );
}
