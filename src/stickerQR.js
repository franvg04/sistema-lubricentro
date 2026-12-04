import QRCode from "qrcode";
import { h, fmtFecha, fmtPatente } from "./security.js";
import { TALLER } from "./config.js";
import { urlFicha } from "./compartirQR.js";

export const TAMANOS = {
  chico: "Etiqueta 62 × 40 mm",
  medio: "Sticker 90 × 55 mm (A4)",
};
const km = (n) => Number(n).toLocaleString("es-AR");

// Arma el sticker en un área oculta y abre el diálogo de impresión (el CSS @media print oculta todo lo demás).
export async function imprimirSticker(v, tamano, cantidad) {
  if (!Object.hasOwn(TAMANOS, tamano)) throw new Error("tamaño inválido");
  const copias = Math.min(Math.max(parseInt(cantidad, 10) || 1, 1), 12);
  const qr = await QRCode.toDataURL(urlFicha(v.patente), {
    margin: 1,
    width: 400,
  });

  const sticker = () =>
    h(
      "div",
      { class: `sticker ${tamano}` },
      h(
        "div",
        { class: "s-head" },
        h("strong", {}, TALLER.nombre),
        h("span", {}, "Próximo service"),
      ),
      h(
        "div",
        { class: "s-body" },
        h(
          "div",
          { class: "s-info" },
          h("div", { class: "s-patente" }, fmtPatente(v.patente)),
          h(
            "div",
            { class: "s-fecha" },
            v.proxima_fecha ? fmtFecha(v.proxima_fecha) : "Consultá la fecha",
          ),
          v.proximo_km != null
            ? h("div", { class: "s-km" }, `o a los ${km(v.proximo_km)} km`)
            : null,
        ),
        h("img", { class: "s-qr", src: qr, alt: "" }),
      ),
      h(
        "div",
        { class: "s-foot" },
        v.ultimo_service_fecha
          ? h(
              "span",
              {},
              `Último: ${fmtFecha(v.ultimo_service_fecha)}${v.ultimo_service_km != null ? ` · ${km(v.ultimo_service_km)} km` : ""}`,
            )
          : null,
        v.aceite_motor ? h("span", {}, `Aceite: ${v.aceite_motor}`) : null,
        h("span", {}, `Escaneá o ingresá tu patente en ${location.host}`),
      ),
    );

  let area = document.getElementById("print-area");
  if (!area) {
    area = h("div", { id: "print-area" });
    document.body.append(area);
  }
  area.className = `print-area ${tamano}`;
  area.replaceChildren(...Array.from({ length: copias }, sticker));
  await Promise.all(
    [...area.querySelectorAll("img")].map((i) => i.decode().catch(() => {})),
  );
  window.print();
}
