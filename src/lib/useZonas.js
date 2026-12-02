import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from './supabase';
import { opcionesZona, ZONAS_RESPALDO } from '../data/opciones';

/**
 * Zonas para los filtros, leídas de la tabla `zona` (lectura pública).
 * Mientras cargan, o si Supabase no está disponible, `zonas` es ZONAS_RESPALDO (sin id).
 * Cada opción: { id, valor (slug para la URL), etiqueta }.
 *
 * Devuelve { zonas, listas }: `listas` es true cuando ya se intentó leer la tabla.
 */
export function useZonas() {
  const [estado, setEstado] = useState({ zonas: ZONAS_RESPALDO, listas: !isSupabaseConfigured });

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let activo = true;

    supabase
      .from('zona')
      .select('id, nombre')
      .order('nombre')
      .then(({ data, error }) => {
        if (!activo) return;
        setEstado({
          zonas: !error && data?.length ? opcionesZona(data) : ZONAS_RESPALDO,
          listas: true,
        });
      });

    return () => {
      activo = false;
    };
  }, []);

  return estado;
}
