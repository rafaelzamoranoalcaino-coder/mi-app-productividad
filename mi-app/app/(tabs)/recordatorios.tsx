import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTema } from '@/lib/contexto-tema';
import { claveFecha, desdeClave, formatoCorto } from '@/lib/fechas';
import { cancelarAvisos, programarAviso } from '@/lib/notificaciones';
import { useRecarga } from '@/lib/usar-recarga';

// aviso: id de la notificación programada, para cancelarla al borrar.
type Recordatorio = { id: number; texto: string; fecha: string; hora: string; aviso?: string };

function momento(r: Recordatorio): Date {
  const d = desdeClave(r.fecha);
  const [h, m] = r.hora.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

const ordenar = (lista: Recordatorio[]) =>
  [...lista].sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));

export default function RecordatoriosScreen() {
  const { paleta } = useTema();
  const [recordatorios, setRecordatorios] = useState<Recordatorio[]>([]);
  const [nuevo, setNuevo] = useState('');
  const [fecha, setFecha] = useState(new Date());
  const [hora, setHora] = useState(new Date());
  const [mostrarFecha, setMostrarFecha] = useState(false);
  const [mostrarHora, setMostrarHora] = useState(false);
  const [aviso, setAviso] = useState('');

  useRecarga(() => {
    AsyncStorage.getItem('recordatorios').then(g => setRecordatorios(g ? ordenar(JSON.parse(g)) : []));
  });

  const actualizar = (nuevos: Recordatorio[]) => {
    const ordenados = ordenar(nuevos);
    setRecordatorios(ordenados);
    AsyncStorage.setItem('recordatorios', JSON.stringify(ordenados));
  };

  const agregar = async () => {
    const texto = nuevo.trim();
    if (texto === '') return;
    const r: Recordatorio = {
      id: Date.now(),
      texto,
      fecha: claveFecha(fecha),
      hora: `${String(hora.getHours()).padStart(2, '0')}:${String(hora.getMinutes()).padStart(2, '0')}`,
    };
    setNuevo('');
    const cuando = momento(r);
    if (cuando <= new Date()) {
      setAviso('Esa fecha y hora ya pasaron: se guardó, pero no va a sonar.');
    } else {
      setAviso('');
      r.aviso = (await programarAviso(cuando, '🔔 Recordatorio', texto)) ?? undefined;
    }
    actualizar([...recordatorios, r]);
  };

  const eliminar = (id: number) => {
    const r = recordatorios.find(x => x.id === id);
    cancelarAvisos(r?.aviso ? [r.aviso] : undefined);
    actualizar(recordatorios.filter(x => x.id !== id));
  };

  const ahora = new Date();
  const proximos = recordatorios.filter(r => momento(r) > ahora);
  const pasados = recordatorios.filter(r => momento(r) <= ahora).reverse();

  const borrarPasados = () => actualizar(proximos);

  const renderItem = (r: Recordatorio, pasado: boolean) => (
    <View key={r.id} style={[styles.item, { backgroundColor: paleta.superficie, borderColor: paleta.borde }, pasado && styles.itemPasado]}>
      <View style={[styles.itemIconWrap, { backgroundColor: paleta.acentoSuave }]}>
        <Text style={{fontSize: 18}}>{pasado ? '✓' : '🔔'}</Text>
      </View>
      <View style={{flex:1}}>
        <Text style={[styles.itemTexto, { color: paleta.texto }]}>{r.texto}</Text>
        <Text style={[styles.itemFecha, { color: paleta.textoMuted }]}>📅 {formatoCorto(r.fecha)} · 🕐 {r.hora}</Text>
      </View>
      <TouchableOpacity onPress={() => eliminar(r.id)}>
        <Text style={styles.eliminar}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: paleta.fondo }}>
      <View style={[styles.header, { backgroundColor: paleta.header }]}>
        <Text style={styles.headerTitulo}>🔔 Recordatorios</Text>
      </View>

      <View style={[styles.inputWrap, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}>
        <TextInput
          style={[styles.input, { backgroundColor: paleta.fondo, borderColor: paleta.borde, color: paleta.texto }]}
          placeholder="Nombre del recordatorio..."
          placeholderTextColor={paleta.textoMuted}
          value={nuevo}
          onChangeText={setNuevo}
        />
        <View style={styles.fechaRow}>
          <TouchableOpacity style={[styles.fechaBtn, { backgroundColor: paleta.fondo, borderColor: paleta.borde }]} onPress={() => setMostrarFecha(true)}>
            <Text style={[styles.fechaBtnTexto, { color: paleta.texto }]}>📅 {fecha.toLocaleDateString('es-CL')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.fechaBtn, { backgroundColor: paleta.fondo, borderColor: paleta.borde }]} onPress={() => setMostrarHora(true)}>
            <Text style={[styles.fechaBtnTexto, { color: paleta.texto }]}>🕐 {String(hora.getHours()).padStart(2,'0')}:{String(hora.getMinutes()).padStart(2,'0')}</Text>
          </TouchableOpacity>
        </View>
        {mostrarFecha && (
          <DateTimePicker value={fecha} mode="date" onChange={(e, d) => { setMostrarFecha(false); if (e.type === 'set' && d) setFecha(d); }} />
        )}
        {mostrarHora && (
          <DateTimePicker value={hora} mode="time" is24Hour onChange={(e, h) => { setMostrarHora(false); if (e.type === 'set' && h) setHora(h); }} />
        )}
        <TouchableOpacity style={[styles.btnAgregar, { backgroundColor: paleta.header }]} onPress={agregar}>
          <Text style={styles.btnTexto}>+ Agregar recordatorio</Text>
        </TouchableOpacity>
        {aviso !== '' && <Text style={styles.aviso}>{aviso}</Text>}
      </View>

      <ScrollView style={styles.lista} contentContainerStyle={{paddingBottom: 20}}>
        <View style={styles.seccion}>
          {recordatorios.length === 0 ? (
            <View style={[styles.tarjeta, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}>
              <Text style={[styles.tarjetaTexto, { color: paleta.textoMuted }]}>Sin recordatorios aún</Text>
            </View>
          ) : (
            <>
              {proximos.length > 0 && <Text style={[styles.secTitulo, { color: paleta.textoSuave }]}>Próximos</Text>}
              {proximos.map(r => renderItem(r, false))}
              {pasados.length > 0 && (
                <View style={styles.pasadosHeader}>
                  <Text style={[styles.secTitulo, { color: paleta.textoSuave, marginBottom: 0 }]}>Pasados</Text>
                  <TouchableOpacity onPress={borrarPasados}>
                    <Text style={[styles.borrarPasados, { color: paleta.acento }]}>Borrar pasados</Text>
                  </TouchableOpacity>
                </View>
              )}
              {pasados.map(r => renderItem(r, true))}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { padding: 24, paddingTop: 60, backgroundColor: '#1A1917' },
  headerTitulo: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF' },
  inputWrap: { margin: 16, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E5E2DA' },
  input: { backgroundColor: '#F5F3EE', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#E5E2DA', fontSize: 14, marginBottom: 10 },
  fechaRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  fechaBtn: { flex: 1, backgroundColor: '#F5F3EE', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#E5E2DA', alignItems: 'center' },
  fechaBtnTexto: { fontSize: 13, color: '#1A1917' },
  btnAgregar: { backgroundColor: '#1A1917', borderRadius: 10, padding: 14, alignItems: 'center' },
  btnTexto: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  aviso: { fontSize: 12, color: '#D85A30', marginTop: 8, textAlign: 'center' },
  lista: { flex: 1 },
  seccion: { paddingHorizontal: 16, paddingTop: 4 },
  secTitulo: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  pasadosHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 8 },
  borrarPasados: { fontSize: 12, fontWeight: '600' },
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E5E2DA' },
  tarjetaTexto: { fontSize: 14, color: '#A8A59E' },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 6, borderWidth: 1, borderColor: '#E5E2DA', gap: 10 },
  itemPasado: { opacity: 0.55 },
  itemIconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EAF3DE', alignItems: 'center', justifyContent: 'center' },
  itemTexto: { fontSize: 14, color: '#1A1917', fontWeight: '500' },
  itemFecha: { fontSize: 11, color: '#A8A59E', marginTop: 2 },
  eliminar: { fontSize: 16, color: '#CCC9C0', paddingLeft: 8 },
});
