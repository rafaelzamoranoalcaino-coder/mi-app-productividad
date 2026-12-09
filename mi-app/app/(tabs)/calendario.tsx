import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { Calendar } from 'react-native-calendars';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState } from 'react';
import { useTema } from '@/lib/contexto-tema';
import { Diaria, HistorialDiarias, leerHistorial, sincronizarDiarias } from '@/lib/diarias';
import { DIAS, MESES, claveDeTarea, hoyClave } from '@/lib/fechas';
import { useRecarga } from '@/lib/usar-recarga';

const COLOR_PENDIENTE = '#D85A30';
const COLOR_RECORDATORIO = '#378ADD';

function DiaPersonalizado({ date, state, marking, onPress, acento, header, texto, deshabilitado }: any) {
  const esHoy = date.dateString === hoyClave();
  const esSeleccionado = marking?.selected;

  return (
    <TouchableOpacity onPress={() => onPress(date)} style={styles2.diaWrap}>
      <View style={[
        styles2.dia,
        esHoy && [styles2.diaHoy, { backgroundColor: acento || '#3B6D11' }],
        esSeleccionado && [styles2.diaSeleccionado, { backgroundColor: header || '#1A1917' }],
        esHoy && esSeleccionado && [styles2.diaHoySeleccionado, { backgroundColor: header || '#1A1917', borderColor: acento || '#3B6D11' }],
      ]}>
        <Text style={[
          styles2.diaTxt,
          { color: texto },
          state === 'disabled' && { color: deshabilitado },
          esHoy && styles2.diaTxtHoy,
          esSeleccionado && styles2.diaTxtSeleccionado,
        ]}>{date.day}</Text>
      </View>
      <View style={styles2.puntos}>
        {(marking?.puntos ?? []).map((color: string) => (
          <View key={color} style={[styles2.punto, { backgroundColor: color }]} />
        ))}
      </View>
    </TouchableOpacity>
  );
}

const styles2 = StyleSheet.create({
  diaWrap: { alignItems: 'center', justifyContent: 'center', width: 36, height: 46 },
  dia: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  diaHoy: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#3B6D11' },
  diaSeleccionado: { backgroundColor: '#1A1917', borderRadius: 16 },
  diaTxt: { fontSize: 14 },
  diaTxtHoy: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  diaTxtSeleccionado: { color: '#FFFFFF' },
  puntos: { flexDirection: 'row', gap: 2, height: 7, marginTop: 2 },
  punto: { width: 5, height: 5, borderRadius: 3 },
  diaHoySeleccionado: { backgroundColor: '#1A1917', borderWidth: 3, borderColor: '#3B6D11' },
});

type Tarea = { id: number; texto: string; hecha: boolean; fecha?: string };
type Recordatorio = { id: number; texto: string; fecha: string; hora: string };

export default function CalendarioScreen() {
  const { paleta, paletaNombre } = useTema();
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [recordatorios, setRecordatorios] = useState<Recordatorio[]>([]);
  const [diarias, setDiarias] = useState<Diaria[]>([]);
  const [historialDiarias, setHistorialDiarias] = useState<HistorialDiarias>({});
  const [diaSeleccionado, setDiaSeleccionado] = useState(hoyClave());

  useRecarga(() => {
    const cargar = async () => {
      // Primero se cierra el día anterior de las diarias, si corresponde, y después se lee el historial.
      setDiarias(await sincronizarDiarias());
      setHistorialDiarias(await leerHistorial());
      const guardadas = await AsyncStorage.getItem('tareas');
      setTareas(guardadas ? JSON.parse(guardadas) : []);
      const guardadosRec = await AsyncStorage.getItem('recordatorios');
      setRecordatorios(guardadosRec ? JSON.parse(guardadosRec) : []);
    };
    cargar();
  });

  // Cada día puede tener un punto por tipo: tarea pendiente, tarea hecha y recordatorio.
  const markedDates: { [fecha: string]: { puntos: string[]; selected?: boolean } } = {};
  const marcar = (fecha: string, color: string) => {
    const m = (markedDates[fecha] ??= { puntos: [] });
    if (!m.puntos.includes(color)) m.puntos.push(color);
  };
  tareas.forEach(t => {
    const fecha = claveDeTarea(t.fecha);
    if (fecha) marcar(fecha, t.hecha ? paleta.acento : COLOR_PENDIENTE);
  });
  recordatorios.forEach(r => r.fecha && marcar(r.fecha, COLOR_RECORDATORIO));
  markedDates[diaSeleccionado] = { ...(markedDates[diaSeleccionado] ?? { puntos: [] }), selected: true };

  const tareasDia = tareas.filter(t => claveDeTarea(t.fecha) === diaSeleccionado);
  const recordatoriosDia = recordatorios
    .filter(r => r.fecha === diaSeleccionado)
    .sort((a, b) => a.hora.localeCompare(b.hora));

  const hoy = new Date();
  const hoyStr = hoyClave();
  const totalDiarias = diarias.length;
  const hechasDiarias = diarias.filter(t => t.hecha).length;
  const porcentajeDiarias = totalDiarias === 0 ? 0 : Math.round(hechasDiarias / totalDiarias * 100);
  const recordatoriosHoy = recordatorios.filter(r => r.fecha === hoyStr).length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: paleta.fondo }}>
      <View style={[styles.header, { backgroundColor: paleta.header }]}>
        <Text style={styles.headerFecha}>{DIAS[hoy.getDay()]}, {hoy.getDate()} de {MESES[hoy.getMonth()]}</Text>
        <Text style={styles.headerTitulo}>Calendario</Text>
      </View>

      <View style={[styles.calWrap, { borderColor: paleta.borde, backgroundColor: paleta.superficie }]}>
        <Calendar
          // El calendario guarda su tema en caché: la key lo vuelve a crear al cambiar la paleta.
          key={paletaNombre}
          firstDay={1}
          markedDates={markedDates}
          onDayPress={(day: any) => setDiaSeleccionado(day.dateString)}
          dayComponent={(props: any) => (
            <DiaPersonalizado
              {...props}
              onPress={(date: any) => setDiaSeleccionado(date.dateString)}
              acento={paleta.acento}
              header={paleta.header}
              texto={paleta.texto}
              deshabilitado={paleta.borde}
            />
          )}
          theme={{
            backgroundColor: paleta.superficie,
            calendarBackground: paleta.superficie,
            todayTextColor: '#FFFFFF',
            todayBackgroundColor: paleta.acento,
            selectedDayBackgroundColor: paleta.header,
            selectedDayTextColor: '#FFFFFF',
            arrowColor: paleta.header,
            monthTextColor: paleta.texto,
            dayTextColor: paleta.texto,
            textDisabledColor: paleta.borde,
            todayDotColor: '#FFFFFF',
          }}
        />
      </View>

      <View style={[styles.resumenWrap, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}>
        <Text style={[styles.resumenTitulo, { color: paleta.textoSuave }]}>HOY</Text>
        <View style={styles.resumenRow}>
          <View style={[styles.resumenCard, { backgroundColor: paleta.fondo, borderColor: paleta.borde }]}>
            <Text style={[styles.resumenNum, { color: paleta.texto }]}>{tareas.filter(t => !t.hecha).length}</Text>
            <Text style={[styles.resumenLabel, { color: paleta.textoMuted }]}>Tareas{'\n'}pendientes</Text>
          </View>
          <View style={[styles.resumenCard, { backgroundColor: paleta.fondo, borderColor: paleta.borde }]}>
            <Text style={[styles.resumenNum, { color: paleta.acento }]}>{porcentajeDiarias}%</Text>
            <Text style={[styles.resumenLabel, { color: paleta.textoMuted }]}>Diarias{'\n'}completadas</Text>
          </View>
          <View style={[styles.resumenCard, { backgroundColor: paleta.fondo, borderColor: paleta.borde }]}>
            <Text style={[styles.resumenNum, { color: paleta.texto }]}>{recordatoriosHoy}</Text>
            <Text style={[styles.resumenLabel, { color: paleta.textoMuted }]}>Recordatorios{'\n'}hoy</Text>
          </View>
        </View>
</View>

      {diaSeleccionado ? (
        <View style={styles.seccion}>
          {diaSeleccionado === hoyStr ? (
            <View style={[styles.historialCard, { backgroundColor: paleta.acentoSuave, borderColor: paleta.borde }]}>
              <Text style={[styles.secTitulo, { color: paleta.textoSuave }]}>⭐ Diarias hoy</Text>
              <Text style={[styles.historialTexto, { color: paleta.texto }]}>{hechasDiarias}/{totalDiarias} completadas · {porcentajeDiarias}%</Text>
            </View>
          ) : historialDiarias[diaSeleccionado] ? (
            <View style={[styles.historialCard, { backgroundColor: paleta.acentoSuave, borderColor: paleta.borde }]}>
              <Text style={[styles.secTitulo, { color: paleta.textoSuave }]}>⭐ Diarias ese día</Text>
              <Text style={[styles.historialTexto, { color: paleta.texto }]}>
                {historialDiarias[diaSeleccionado].hechas}/{historialDiarias[diaSeleccionado].total} completadas · {historialDiarias[diaSeleccionado].total === 0 ? 0 : Math.round(historialDiarias[diaSeleccionado].hechas / historialDiarias[diaSeleccionado].total * 100)}%
              </Text>
            </View>
          ) : null}

          <Text style={[styles.secTitulo, { color: paleta.textoSuave }]}>📋 Tareas</Text>
          {tareasDia.length === 0 ? (
            <View style={[styles.tarjeta, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}>
              <Text style={[styles.tarjetaTexto, { color: paleta.textoMuted }]}>Sin tareas para este día</Text>
            </View>
          ) : (
            tareasDia.map(t => (
              <View key={t.id} style={[styles.tareaItem, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}>
                <View style={[styles.circulo, t.hecha && { backgroundColor: paleta.acento, borderColor: paleta.acento }]}>
                  {t.hecha && <Text style={styles.check}>✓</Text>}
                </View>
                <Text style={[styles.tareaTexto, { color: paleta.texto }, t.hecha && styles.tareaHecha]}>{t.texto}</Text>
              </View>
            ))
          )}
          {recordatoriosDia.length > 0 && (
            <View style={{ marginTop: 16 }}>
              <Text style={[styles.secTitulo, { color: paleta.textoSuave }]}>🔔 Recordatorios</Text>
              {recordatoriosDia.map(r => (
                <View key={r.id} style={[styles.recItem, { backgroundColor: paleta.acentoSuave }]}>
                  <View style={[styles.recIconWrap, { backgroundColor: paleta.borde }]}>
                    <Text style={{ fontSize: 16 }}>🔔</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.recTexto, { color: paleta.texto }]}>{r.texto}</Text>
                    <Text style={[styles.recHora, { color: paleta.acento }]}>🕐 {r.hora}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      ) : null}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  header: { padding: 24, paddingTop: 60, backgroundColor: '#1A1917' },
  headerFecha: { fontSize: 12, color: '#A8A59E', marginBottom: 4, textTransform: 'capitalize' },
  headerTitulo: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF' },
  calWrap: { margin: 16, backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#E5E2DA' },
  seccion: { padding: 16 },
  secTitulo: { fontSize: 13, fontWeight: '600', color: '#6B6860', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E5E2DA' },
  tarjetaTexto: { fontSize: 14, color: '#A8A59E' },
  tareaItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 6, borderWidth: 1, borderColor: '#E5E2DA', gap: 12 },
  circulo: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#CCC9C0', alignItems: 'center', justifyContent: 'center' },
  check: { color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' },
  tareaTexto: { fontSize: 14, color: '#1A1917', flex: 1 },
  tareaHecha: { textDecorationLine: 'line-through', color: '#A8A59E' },
  recItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EAF3DE', borderRadius: 12, padding: 12, marginBottom: 6, gap: 10 },
  recIconWrap: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#C0DD97', alignItems: 'center', justifyContent: 'center' },
  recTexto: { fontSize: 14, color: '#27500A', fontWeight: '500' },
  recHora: { fontSize: 11, color: '#3B6D11', marginTop: 2 },
  resumenWrap: { margin: 16, borderRadius: 16, padding: 14, borderWidth: 1 },
  resumenTitulo: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  resumenRow: { flexDirection: 'row', gap: 8 },
  resumenCard: { flex: 1, borderRadius: 12, padding: 12, borderWidth: 1, alignItems: 'center' },
  resumenNum: { fontSize: 22, fontWeight: 'bold', marginBottom: 4 },
  resumenLabel: { fontSize: 11, textAlign: 'center', lineHeight: 15 },
  historialCard: { borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 12 },
  historialTexto: { fontSize: 14, fontWeight: '500' },
});