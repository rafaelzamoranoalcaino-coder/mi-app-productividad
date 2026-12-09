import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTema } from '@/lib/contexto-tema';
import { claveDeTarea, claveFecha, desdeClave, formatoCorto, hoyClave } from '@/lib/fechas';
import { cancelarAvisos, programarAviso } from '@/lib/notificaciones';
import { useRecarga } from '@/lib/usar-recarga';

// fecha: 'YYYY-MM-DD' (las tareas antiguas pueden traer un ISO completo).
// avisos: ids de las notificaciones programadas, para poder cancelarlas.
type Tarea = { id: number; texto: string; hecha: boolean; fecha?: string; avisos?: string[] };

const AVISOS = [
  { dias: 7, mensaje: (t: string) => `⏰ En 7 días vence: ${t}` },
  { dias: 3, mensaje: (t: string) => `⚠️ En 3 días vence: ${t}` },
  { dias: 1, mensaje: (t: string) => `🚨 ¡Mañana vence!: ${t}` },
  { dias: 0, mensaje: (t: string) => `🔴 ¡Hoy vence!: ${t}` },
];

async function programarAvisosTarea(texto: string, fecha?: string): Promise<string[]> {
  const clave = claveDeTarea(fecha);
  if (!clave) return [];
  const ids: string[] = [];
  for (const a of AVISOS) {
    const cuando = desdeClave(clave);
    cuando.setDate(cuando.getDate() - a.dias);
    cuando.setHours(9, 0, 0, 0);
    const id = await programarAviso(cuando, 'Recordatorio de tarea', a.mensaje(texto));
    if (id) ids.push(id);
  }
  return ids;
}

// Pendientes primero, ordenadas por fecha (las sin fecha al final); después las hechas.
function ordenar(lista: Tarea[]): Tarea[] {
  const porFecha = (a: Tarea, b: Tarea) =>
    (claveDeTarea(a.fecha) ?? '9999').localeCompare(claveDeTarea(b.fecha) ?? '9999');
  return [
    ...lista.filter(t => !t.hecha).sort(porFecha),
    ...lista.filter(t => t.hecha),
  ];
}

export default function TareasScreen() {
  const { paleta } = useTema();
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [nuevaTarea, setNuevaTarea] = useState('');
  const [fechaSeleccionada, setFechaSeleccionada] = useState<Date | undefined>(undefined);
  const [mostrarFecha, setMostrarFecha] = useState(false);

  useRecarga(() => {
    AsyncStorage.getItem('tareas').then(g => setTareas(g ? ordenar(JSON.parse(g)) : []));
  });

  const actualizar = (nuevas: Tarea[]) => {
    const ordenadas = ordenar(nuevas);
    setTareas(ordenadas);
    AsyncStorage.setItem('tareas', JSON.stringify(ordenadas));
  };

  const agregarTarea = async () => {
    const texto = nuevaTarea.trim();
    if (texto === '') return;
    const fecha = fechaSeleccionada ? claveFecha(fechaSeleccionada) : undefined;
    setNuevaTarea('');
    setFechaSeleccionada(undefined);
    const avisos = await programarAvisosTarea(texto, fecha);
    actualizar([...tareas, { id: Date.now(), texto, hecha: false, fecha, avisos }]);
  };

  const toggleTarea = async (id: number) => {
    const tarea = tareas.find(t => t.id === id);
    if (!tarea) return;
    const hecha = !tarea.hecha;
    // Una tarea hecha no necesita avisos; si se vuelve a abrir, se reprograman los que falten.
    await cancelarAvisos(tarea.avisos);
    const avisos = hecha ? [] : await programarAvisosTarea(tarea.texto, tarea.fecha);
    actualizar(tareas.map(t => (t.id === id ? { ...t, hecha, avisos } : t)));
  };

  const eliminarTarea = (id: number) => {
    cancelarAvisos(tareas.find(t => t.id === id)?.avisos);
    actualizar(tareas.filter(t => t.id !== id));
  };

  const hoy = hoyClave();

  return (
    <View style={{ flex: 1, backgroundColor: paleta.fondo }}>
      <View style={[styles.header, { backgroundColor: paleta.header }]}>
        <Text style={styles.headerTitulo}>📋 Tareas</Text>
      </View>

      <View style={[styles.inputWrap, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}>
        <View style={styles.inputRow}>
          <TextInput
            style={[styles.input, { backgroundColor: paleta.fondo, borderColor: paleta.borde, color: paleta.texto }]}
            placeholder="Nueva tarea..."
            placeholderTextColor={paleta.textoMuted}
            value={nuevaTarea}
            onChangeText={setNuevaTarea}
            onSubmitEditing={agregarTarea}
          />
          <TouchableOpacity style={[styles.btnFecha, { backgroundColor: paleta.fondo, borderColor: paleta.borde }]} onPress={() => setMostrarFecha(true)}>
            <Text style={styles.btnFechaTexto}>📅</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btnAgregar, { backgroundColor: paleta.header }]} onPress={agregarTarea}>
            <Text style={styles.btnTexto}>+</Text>
          </TouchableOpacity>
        </View>
        {fechaSeleccionada && (
          <TouchableOpacity onPress={() => setFechaSeleccionada(undefined)}>
            <Text style={[styles.fechaPreview, { color: paleta.textoSuave }]}>
              📅 Vence el {fechaSeleccionada.toLocaleDateString('es-CL')}  ·  ✕ quitar
            </Text>
          </TouchableOpacity>
        )}
        {mostrarFecha && (
          <DateTimePicker
            value={fechaSeleccionada || new Date()}
            mode="date"
            display="default"
            onChange={(event, date) => {
              setMostrarFecha(false);
              if (event.type === 'set' && date) setFechaSeleccionada(date);
            }}
          />
        )}
      </View>

      <ScrollView style={styles.lista} contentContainerStyle={{paddingBottom: 20}}>
        {tareas.length === 0 ? (
          <View style={styles.seccion}>
            <View style={[styles.tarjeta, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}>
              <Text style={[styles.tarjetaTexto, { color: paleta.textoMuted }]}>No hay tareas aún</Text>
            </View>
          </View>
        ) : (
          <View style={styles.seccion}>
            {tareas.map(t => {
              const clave = claveDeTarea(t.fecha);
              const vencida = !t.hecha && !!clave && clave < hoy;
              const venceHoy = !t.hecha && clave === hoy;
              return (
                <View key={t.id} style={[styles.tareaItem, { backgroundColor: paleta.superficie, borderColor: vencida ? COLOR_VENCIDA : paleta.borde }]}>
                  <TouchableOpacity onPress={() => toggleTarea(t.id)} style={styles.tareaRow}>
                    <View style={[styles.circulo, t.hecha && { backgroundColor: paleta.acento, borderColor: paleta.acento }]}>
                      {t.hecha && <Text style={styles.check}>✓</Text>}
                    </View>
                    <View style={{flex:1}}>
                      <Text style={[styles.tareaTexto, { color: paleta.texto }, t.hecha && styles.tareaHecha]}>{t.texto}</Text>
                      {clave && (
                        <Text style={[styles.fechaTarea, { color: vencida || venceHoy ? COLOR_VENCIDA : paleta.textoMuted }]}>
                          📅 {formatoCorto(clave)}{vencida ? ' · vencida' : venceHoy ? ' · vence hoy' : ''}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => eliminarTarea(t.id)}>
                    <Text style={styles.eliminar}>✕</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const COLOR_VENCIDA = '#D85A30';

const styles = StyleSheet.create({
  header: { padding: 24, paddingTop: 60, backgroundColor: '#1A1917' },
  headerTitulo: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF' },
  inputWrap: { margin: 16, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E5E2DA' },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, backgroundColor: '#F5F3EE', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#E5E2DA', fontSize: 14 },
  btnAgregar: { backgroundColor: '#1A1917', borderRadius: 10, width: 46, alignItems: 'center', justifyContent: 'center' },
  btnTexto: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' },
  btnFecha: { backgroundColor: '#F5F3EE', borderRadius: 10, width: 46, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E5E2DA' },
  btnFechaTexto: { fontSize: 20 },
  fechaPreview: { fontSize: 12, color: '#6B6860', marginTop: 8, paddingLeft: 4 },
  lista: { flex: 1 },
  seccion: { paddingHorizontal: 16, paddingTop: 4 },
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E5E2DA' },
  tarjetaTexto: { fontSize: 14, color: '#A8A59E' },
  tareaItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 6, borderWidth: 1, borderColor: '#E5E2DA' },
  tareaRow: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  circulo: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#CCC9C0', alignItems: 'center', justifyContent: 'center' },
  check: { color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' },
  tareaTexto: { fontSize: 14, color: '#1A1917', flex: 1 },
  tareaHecha: { textDecorationLine: 'line-through', color: '#A8A59E' },
  fechaTarea: { fontSize: 11, color: '#A8A59E', marginTop: 2 },
  eliminar: { fontSize: 16, color: '#CCC9C0', paddingLeft: 8 },
});
