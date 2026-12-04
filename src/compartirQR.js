import { TALLER } from "./config.js";
import { fmtFecha, fmtPatente } from "./security.js";

// Enlace público a la ficha del vehículo (es el mismo que lleva el QR).
export const urlFicha = (patente) => `${location.origin}/#/c/${patente}`;

// Normaliza un teléfono argentino a formato WhatsApp (549 + área + número, sin 0 ni 15).
// Acepta: 3546123456 · 03546 15123456 · +54 9 3546 123456 · (011) 15-1234-5678. Devuelve null si no es válido.
export function telefonoWhatsApp(raw) {
  let d = String(raw ?? "")
    .replace(/\D/g, "")
    .replace(/^0+/, "");
  if (d.startsWith("54")) {
    d = d.slice(2);
    if (d.startsWith("9")) d = d.slice(1);
  } // ya traía +54 (y el 9 de móvil)
  if (d.length === 12) {
    // área + 15 + número: se quita el 15
    for (const a of [2, 3, 4])
      if (d.slice(a, a + 2) === "15") {
        d = d.slice(0, a) + d.slice(a + 2);
        break;
      }
  }
  return /^\d{10}$/.test(d) ? `549${d}` : null;
}

export function mensajeCliente(v) {
  const nombre = (v.cliente_nombre || "").trim().split(/\s+/)[0];
  const lineas = [
    `Hola${nombre ? ` ${nombre}` : ""}! Te compartimos la ficha de service de tu ${v.marca_modelo} (patente ${fmtPatente(v.patente)}) de ${TALLER.nombre}.`,
  ];
  const prox = [];
  if (v.proxima_fecha) prox.push(`el ${fmtFecha(v.proxima_fecha)}`);
  if (v.proximo_km != null)
    prox.push(`a los ${Number(v.proximo_km).toLocaleString("es-AR")} km`);
  if (prox.length) lineas.push(`Tu próximo service es ${prox.join(" o ")}.`);
  lineas.push(`Mirá tu ficha y coordiná tu turno acá: ${urlFicha(v.patente)}`);
  return lineas.join("\n");
}

// Solo se arma con dígitos ya validados y texto codificado: no hay forma de inyectar nada.
export const urlWhatsApp = (telefono, texto) =>
  `https://wa.me/${telefono}?text=${encodeURIComponent(texto)}`;
