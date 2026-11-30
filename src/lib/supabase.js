import { createClient } from '@supabase/supabase-js';

// Vite expone únicamente variables de entorno que comienzan con el prefijo VITE_.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured && import.meta.env.DEV) {
  console.warn(
    '[RESIMET] Supabase aún no está configurado en .env. ' +
      'Copia .env.example a .env cuando las credenciales estén listas.'
  );
}

/**
 * Cliente compartido de Supabase.
 * Devuelve `null` si las variables aún no existen para no bloquear el desarrollo
 * de las vistas estáticas antes de conectar la base de datos.
 */
export const supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabaseAnonKey) : null;
