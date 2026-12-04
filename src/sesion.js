// Vigilante global de sesión. Corre siempre (no solo en la vista del Taller), así que
// salir a otra pestaña, dormir la PC o dejar el navegador abierto no mantiene la sesión viva.
import { supabase } from "./supabase.js";

const IDLE_MS = 15 * 60 * 1000; // cierre por inactividad
const MAX_MS = 8 * 60 * 60 * 1000; // duración máxima absoluta, aunque haya actividad
const K_ULTIMA = "fs_ultima",
  K_INICIO = "fs_inicio",
  K_AVISO = "fs_aviso";

const ss = {
  get: (k) => {
    try {
      return sessionStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      sessionStorage.setItem(k, v);
    } catch {
      /* ignorar */
    }
  },
  del: (k) => {
    try {
      sessionStorage.removeItem(k);
    } catch {
      /* ignorar */
    }
  },
};

let iniciado = false,
  ultimoMarcado = 0;

function marcarActividad() {
  const ahora = Date.now();
  if (ahora - ultimoMarcado < 5000) return; // como mucho cada 5 s
  ultimoMarcado = ahora;
  if (ss.get(K_INICIO)) ss.set(K_ULTIMA, String(ahora)); // solo cuenta si hay sesión
}

async function expirar(aviso) {
  ss.set(K_AVISO, aviso);
  await supabase.auth.signOut({ scope: "local" }); // solo este dispositivo
}

async function revisar() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    ss.del(K_INICIO);
    ss.del(K_ULTIMA);
    return;
  }
  const ahora = Date.now(),
    inicio = Number(ss.get(K_INICIO)),
    ultima = Number(ss.get(K_ULTIMA));
  if (!inicio || !ultima) {
    ss.set(K_INICIO, String(ahora));
    ss.set(K_ULTIMA, String(ahora));
    return;
  }
  if (ahora - ultima > IDLE_MS)
    return expirar("Sesión cerrada por inactividad. Ingresá de nuevo.");
  if (ahora - inicio > MAX_MS)
    return expirar(
      "Sesión cerrada: se alcanzó el tiempo máximo. Ingresá de nuevo.",
    );
}

export function vigilarSesion() {
  if (iniciado) return;
  iniciado = true;
  ["click", "keydown", "touchstart", "pointerdown", "scroll"].forEach((e) =>
    window.addEventListener(e, marcarActividad, {
      passive: true,
      capture: true,
    }),
  );
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) revisar();
  });
  setInterval(revisar, 30_000);
  supabase.auth.onAuthStateChange((evento) => {
    if (evento === "SIGNED_IN" && !ss.get(K_INICIO)) {
      ss.set(K_INICIO, String(Date.now()));
      ss.set(K_ULTIMA, String(Date.now()));
    }
    if (evento === "SIGNED_OUT") {
      ss.del(K_INICIO);
      ss.del(K_ULTIMA);
    }
  });
  revisar();
}

// Mensaje a mostrar en el login ("cerrada por inactividad"); se muestra una sola vez.
export function consumirAviso() {
  const a = ss.get(K_AVISO);
  ss.del(K_AVISO);
  return a || "";
}
