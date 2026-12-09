import AsyncStorage from '@react-native-async-storage/async-storage';
import { claveFecha, hoyClave } from './fechas';

export type Seccion = 'mañana' | 'tarde' | 'noche';
export type Diaria = { id: number; texto: string; hecha: boolean; seccion: Seccion };
export type HistorialDiarias = { [fecha: string]: { hechas: number; total: number } };

// Normaliza lo guardado en 'fecha_diarias'. Versiones anteriores guardaban
// Date.toDateString() ("Tue Jun 10 2026"); ahora se guarda 'YYYY-MM-DD'.
function aClave(valor: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
  const d = new Date(valor);
  return isNaN(d.getTime()) ? null : claveFecha(d);
}

export async function leerHistorial(): Promise<HistorialDiarias> {
  const h = await AsyncStorage.getItem('historial_diarias');
  return h ? JSON.parse(h) : {};
}

export async function guardarDiarias(lista: Diaria[]) {
  await AsyncStorage.setItem('diarias', JSON.stringify(lista));
}

/**
 * Lee las diarias y, si cambió el día desde la última vez, guarda el resultado
 * del día anterior en el historial y desmarca todas. La llaman Diarias y
 * Calendario, así el cierre del día no depende de qué pestaña se abra primero.
 */
export async function sincronizarDiarias(): Promise<Diaria[]> {
  const [guardadas, fechaGuardada] = await Promise.all([
    AsyncStorage.getItem('diarias'),
    AsyncStorage.getItem('fecha_diarias'),
  ]);
  let lista: Diaria[] = guardadas ? JSON.parse(guardadas) : [];
  const hoy = hoyClave();
  const ultima = fechaGuardada ? aClave(fechaGuardada) : null;

  if (ultima && ultima !== hoy) {
    if (lista.length > 0) {
      const historial = await leerHistorial();
      historial[ultima] = { hechas: lista.filter(t => t.hecha).length, total: lista.length };
      await AsyncStorage.setItem('historial_diarias', JSON.stringify(historial));
    }
    lista = lista.map(t => ({ ...t, hecha: false }));
    await guardarDiarias(lista);
  }
  if (ultima !== hoy) await AsyncStorage.setItem('fecha_diarias', hoy);
  return lista;
}
