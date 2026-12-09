import { useEffect } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { TemaProvider } from '@/lib/contexto-tema';
import { configurarNotificaciones } from '@/lib/notificaciones';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    configurarNotificaciones();
  }, []);

  return (
    <TemaProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
        {/* Todos los encabezados son oscuros: íconos de la barra de estado en blanco. */}
        <StatusBar style="light" />
      </ThemeProvider>
    </TemaProvider>
  );
}
