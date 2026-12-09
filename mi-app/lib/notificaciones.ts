import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CANAL = 'recordatorios';
const disponible = Platform.OS !== 'web';

/** Se llama una vez al abrir la app (desde app/_layout.tsx). */
export async function configurarNotificaciones() {
  if (!disponible) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
  // En Android 13+ el permiso no se puede pedir hasta que exista un canal.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Tareas y recordatorios',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }
}

async function tienePermiso(): Promise<boolean> {
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  const pedido = await Notifications.requestPermissionsAsync();
  return pedido.granted;
}

/** Programa un aviso. Devuelve su id, o null si la fecha ya pasó o no hay permiso. */
export async function programarAviso(fecha: Date, titulo: string, cuerpo: string): Promise<string | null> {
  if (!disponible || fecha <= new Date()) return null;
  try {
    if (!(await tienePermiso())) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title: titulo, body: cuerpo },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fecha, channelId: CANAL },
    });
  } catch (e) {
    console.warn('No se pudo programar el aviso', e);
    return null;
  }
}

export async function cancelarAvisos(ids?: string[]) {
  if (!disponible || !ids) return;
  await Promise.all(ids.map(id => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
}
