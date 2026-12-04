import { h, limpiar } from "./security.js";

// Campos obligatorios en cada service (Sí / No: ¿se cambió?)
export const OBLIGATORIOS = [
  ["filtro_aceite", "Filtro de aceite"],
  ["filtro_aire", "Filtro de aire"],
  ["filtro_combustible", "Filtro de combustible"],
  ["filtro_habitaculo", "Filtro de habitáculo"],
];
// Opcionales (Sin dato / Sí / No)
export const OPCIONALES = [
  ["engrase", "Engrase"],
  ["liquido_freno", "Líquido de freno"],
  ["fluido_hidraulico", "Fluido hidráulico"],
  ["transmision", "Transmisión"],
  ["carter", "Cárter"],
  ["refrigeracion", "Refrigeración / radiador"],
  ["bateria", "Batería"],
];

// Etiquetas "Filtro de aire: Sí" para un service (los opcionales sin dato no se muestran).
export function chipsServicio(s) {
  const tags = [...OBLIGATORIOS, ...OPCIONALES]
    .filter(([k]) => typeof s[k] === "boolean")
    .map(([k, l]) =>
      h(
        "span",
        { class: `tag ${s[k] ? "si" : "no"}` },
        `${l}: ${s[k] ? "Sí" : "No"}`,
      ),
    );
  return h("div", { class: "tags" }, ...tags);
}

// Valida y convierte los campos de un service (misma regla al cargar y al editar).
// `f` es un objeto de inputs: fecha, km, proxKm, proxFecha, aceite_motor, trabajos y cada filtro/opcional.
export function leerService(f) {
  const num = (el) => (el.value === "" ? null : Number(el.value));
  const kmOk = (n) =>
    n === null || (Number.isInteger(n) && n >= 0 && n <= 3_000_000);
  const fecha = f.fecha.value,
    proxF = f.proxFecha.value || null,
    km = num(f.km),
    proxKm = num(f.proxKm);
  const aceite = limpiar(f.aceite_motor.value, 80);
  if (!fecha) return { error: "Falta la fecha del service." };
  if (!kmOk(km) || !kmOk(proxKm)) return { error: "Kilometraje inválido." };
  if (proxF && proxF < fecha)
    return { error: "La próxima fecha no puede ser anterior al service." };
  if (aceite.length < 2)
    return { error: "Falta indicar el aceite de motor colocado." };
  const datos = {
    fecha,
    km,
    proximo_km: proxKm,
    proxima_fecha: proxF,
    aceite_motor: aceite,
    trabajos_realizados: limpiar(f.trabajos.value, 1000) || null,
  };
  for (const [k, l] of OBLIGATORIOS) {
    if (f[k].value === "") return { error: `Indicá si se cambió: ${l}.` };
    datos[k] = f[k].value === "si";
  }
  for (const [k] of OPCIONALES)
    datos[k] = f[k].value === "" ? null : f[k].value === "si";
  return { datos };
}

// Campos de un service ya cargado, para el formulario de edición. Llena el objeto `f` con los inputs.
export function camposService(f, s = {}) {
  const val = (x) => (x == null ? "" : String(x));
  const campo = (k, label, attrs, cls = "") => {
    f[k] = h("input", { autocomplete: "off", ...attrs });
    return h("div", { class: cls }, h("label", {}, label), f[k]);
  };
  const sino = (k, label, req) => {
    const el = h(
      "select",
      {},
      h("option", { value: "" }, req ? "Elegir…" : "Sin dato"),
      h("option", { value: "si" }, "Sí"),
      h("option", { value: "no" }, "No"),
    );
    el.value = typeof s[k] === "boolean" ? (s[k] ? "si" : "no") : "";
    f[k] = el;
    return h("div", {}, h("label", {}, req ? `${label} *` : label), el);
  };
  f.trabajos = h("textarea", { maxlength: 1000 });
  f.trabajos.value = s.trabajos_realizados || "";
  return h(
    "div",
    {},
    h("h4", { class: "seccion" }, "Visita"),
    h(
      "div",
      { class: "grid" },
      campo("fecha", "Fecha del service *", {
        type: "date",
        value: val(s.fecha),
      }),
      campo("km", "Km", {
        type: "number",
        min: 0,
        max: 3000000,
        value: val(s.km),
      }),
      campo("proxKm", "Próximo (km)", {
        type: "number",
        min: 0,
        max: 3000000,
        value: val(s.proximo_km),
      }),
      campo("proxFecha", "Próximo (fecha)", {
        type: "date",
        value: val(s.proxima_fecha),
      }),
    ),
    h("h4", { class: "seccion" }, "Service realizado (obligatorio)"),
    h(
      "div",
      { class: "grid" },
      campo(
        "aceite_motor",
        "Aceite de motor colocado *",
        { maxlength: 80, value: val(s.aceite_motor) },
        "full",
      ),
      ...OBLIGATORIOS.map(([k, l]) => sino(k, l, true)),
    ),
    h("h4", { class: "seccion" }, "Controles adicionales (opcional)"),
    h(
      "div",
      { class: "grid" },
      ...OPCIONALES.map(([k, l]) => sino(k, l, false)),
    ),
    h("label", {}, "Observaciones / otros trabajos"),
    f.trabajos,
  );
}
