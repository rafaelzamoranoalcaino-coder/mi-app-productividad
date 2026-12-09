// Utilidades de fecha compartidas por todas las pantallas.

export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

// Fecha local en formato YYYY-MM-DD (el que usa react-native-calendars).
export function claveFecha(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function hoyClave(): string {
  return claveFecha(new Date());
}

// Convierte 'YYYY-MM-DD' en un Date local (sin el corrimiento de zona horaria de new Date('YYYY-MM-DD')).
export function desdeClave(clave: string): Date {
  const [a, m, d] = clave.split('-').map(Number);
  return new Date(a, m - 1, d);
}

// Las tareas antiguas guardaban la fecha como ISO completo; las nuevas, como 'YYYY-MM-DD'.
export function claveDeTarea(fecha?: string): string | undefined {
  if (!fecha) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fecha;
  const d = new Date(fecha);
  return isNaN(d.getTime()) ? undefined : claveFecha(d);
}

export function formatoCorto(clave: string): string {
  return desdeClave(clave).toLocaleDateString('es-CL');
}
