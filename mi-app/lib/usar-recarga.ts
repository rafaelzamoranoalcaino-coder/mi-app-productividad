import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

/**
 * Ejecuta `cargar` cada vez que la pestaña recibe foco y cada vez que la app
 * vuelve al primer plano (por ejemplo, al día siguiente sin haberla cerrado).
 */
export function useRecarga(cargar: () => void) {
  const ref = useRef(cargar);
  useEffect(() => {
    ref.current = cargar;
  });

  useFocusEffect(useCallback(() => { ref.current(); }, []));

  useEffect(() => {
    const sub = AppState.addEventListener('change', estado => {
      if (estado === 'active') ref.current();
    });
    return () => sub.remove();
  }, []);
}
