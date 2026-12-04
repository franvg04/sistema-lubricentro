export const PATENTE_RE = /^[A-Z0-9]{6,7}$/;
export const TEL_RE = /^[0-9+ ()-]{6,20}$/;

export const normPatente = (s) =>
  String(s ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
export const limpiar = (s, max) =>
  String(s ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);

// Constructor DOM seguro: el texto siempre va como nodo de texto (nunca innerHTML),
// así un dato malicioso guardado en la base no puede ejecutar código (XSS).
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k.startsWith("on") && typeof v === "function")
      el.addEventListener(k.slice(2), v);
    else if (
      /^(class|id|type|href|placeholder|maxlength|autocomplete|inputmode|role|alt|src|value|min|max|step|required|name|for|playsinline|muted|disabled|title|target|rel)$/.test(
        k,
      )
    )
      el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function fmtFecha(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export const ESTADOS = { ok: "Al día", proximo: "Próximo", vencido: "Vencido" };
export const estadoSeguro = (e) => (Object.hasOwn(ESTADOS, e) ? e : "ok");

export function textoDias(d, estado) {
  if (d == null) return "Sin fecha de próximo service cargada";
  if (estado === "vencido") return `Service vencido hace ${Math.abs(d)} día(s)`;
  if (d === 0) return "Tu service es hoy";
  return `Faltan ${d} día(s) para tu próximo service`;
}

// Límite de consultas del lado cliente (solo UX; la defensa real es de Supabase/servidor).
export function crearLimitador(max, ventanaMs) {
  const hits = [];
  return () => {
    const now = Date.now();
    while (hits.length && now - hits[0] > ventanaMs) hits.shift();
    if (hits.length >= max) return false;
    hits.push(now);
    return true;
  };
}

export function fmtPatente(p) {
  const s = normPatente(p);
  if (/^[A-Z]{2}\d{3}[A-Z]{2}$/.test(s))
    return `${s.slice(0, 2)} ${s.slice(2, 5)} ${s.slice(5)}`;
  if (/^[A-Z]{3}\d{3}$/.test(s)) return `${s.slice(0, 3)} ${s.slice(3)}`;
  return s;
}
export const plate = (p, big = false) =>
  h(
    "span",
    { class: big ? "plate big" : "plate" },
    h("i", {}, "ARGENTINA"),
    h("b", {}, fmtPatente(p)),
  );
export function diasCorto(d, estado) {
  if (d == null) return "—";
  if (estado === "vencido") return `hace ${Math.abs(d)} d`;
  return d === 0 ? "hoy" : `en ${d} d`;
}

export const capitalizarPalabras = (texto) => {
  if (!texto) return "";

  return texto
    .trim()
    .toLowerCase()
    .replace(/\b\p{L}/gu, (letra) => letra.toUpperCase());
};
