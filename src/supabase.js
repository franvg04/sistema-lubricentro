import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (!url || !key)
  throw new Error("Faltan las variables de entorno de Supabase (.env)");

// La sesión se guarda en sessionStorage: se borra sola al cerrar la pestaña o el navegador.
// (Con localStorage sobrevivía días y se renovaba sin límite.)
const almacen =
  typeof sessionStorage !== "undefined" ? sessionStorage : undefined;

// Limpieza: borra restos de sesiones guardadas por versiones anteriores en localStorage.
try {
  Object.keys(localStorage)
    .filter((k) => /^sb-.*-auth-token/.test(k))
    .forEach((k) => localStorage.removeItem(k));
} catch {
  /* sin acceso a localStorage: nada que limpiar */
}

// La clave anon es pública por diseño: la seguridad real está en RLS (sql/schema.sql).
export const supabase = createClient(url, key, {
  auth: {
    storage: almacen,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
