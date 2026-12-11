import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { AuthContext } from './auth-context';

/**
 * Proveedor global de autenticación con Supabase Auth.
 * Soporta Google OAuth (cuentas institucionales UNIMET / Gmail) y
 * enlace mágico por correo (Outlook, Yahoo, iCloud, etc.), sin contraseñas.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return undefined;
    }

    let active = true;

    async function resolveRole(currentSession) {
      if (!currentSession?.user) {
        if (active) setIsAdmin(false);
        return;
      }

      // Sincroniza correos preautorizados en `administrador_autorizado` y verifica rol activo.
      const { data: esAdminRpc, error: rpcErr } = await supabase.rpc('sincronizar_acceso_admin');
      if (!rpcErr) {
        if (active) setIsAdmin(Boolean(esAdminRpc));
        return;
      }

      // Respaldo retrocompatible si aún no se ejecuta la migración 006
      const { data } = await supabase
        .from('administrador')
        .select('id')
        .eq('id', currentSession.user.id)
        .maybeSingle();

      if (active) {
        setIsAdmin(Boolean(data));
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const currentSession = data?.session ?? null;
      setSession(currentSession);
      resolveRole(currentSession).finally(() => {
        if (active) setLoading(false);
      });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      resolveRole(nextSession ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signInWithGoogle() {
    if (!supabase) {
      return { error: new Error('Supabase aún no está configurado en las variables de entorno.') };
    }
    return supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/cuenta`,
      },
    });
  }

  async function signInWithMagicLink(email) {
    if (!supabase) {
      return { error: new Error('Supabase aún no está configurado en las variables de entorno.') };
    }
    return supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: `${window.location.origin}/cuenta`,
      },
    });
  }

  async function signOut() {
    if (!supabase) return { error: null };
    return supabase.auth.signOut();
  }

  const value = {
    session,
    user: session?.user ?? null,
    isAdmin,
    loading,
    isSupabaseConfigured,
    signInWithGoogle,
    signInWithMagicLink,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
