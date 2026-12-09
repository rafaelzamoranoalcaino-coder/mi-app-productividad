import { Redirect } from 'expo-router';

// Pantalla de inicio: la app abre en el Calendario.
export default function Inicio() {
  return <Redirect href="/calendario" />;
}
