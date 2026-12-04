import { h } from "./security.js";
import { TALLER, SPONSORS } from "./config.js";

// Solo rutas locales simples (la CSP bloquea imágenes de otros sitios, a propósito).
export const rutaOk = (r) =>
  typeof r === "string" && /^\/[A-Za-z0-9_\-./]+$/.test(r) && !r.includes("..");
const iniciales = () =>
  TALLER.nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "FS";

export function logo(clase = "") {
  const respaldo = () => h("span", { class: `logo ${clase}` }, iniciales());
  if (!rutaOk(TALLER.logo)) return respaldo();
  const img = h("img", {
    class: `logo-img ${clase}`,
    src: TALLER.logo,
    alt: `Logo de ${TALLER.nombre}`,
  });
  img.addEventListener("error", () => img.replaceWith(respaldo()));
  return img;
}

export function sponsors() {
  const lista = SPONSORS.filter(
    (s) => s && typeof s.nombre === "string" && s.nombre.trim(),
  );
  if (!lista.length) return null;
  const tarjeta = (s) => {
    const dentro = rutaOk(s.logo)
      ? h("img", { class: "sponsor-img", src: s.logo, alt: s.nombre })
      : h("span", { class: "sponsor-name" }, s.nombre);
    return /^https:\/\/\S+$/.test(s.url || "")
      ? h(
          "a",
          {
            class: "sponsor",
            href: s.url,
            target: "_blank",
            rel: "noopener noreferrer",
            title: s.nombre,
          },
          dentro,
        )
      : h("div", { class: "sponsor", title: s.nombre }, dentro);
  };
  return h(
    "section",
    { class: "panel sponsors" },
    h(
      "div",
      { class: "row between wrap" },
      h("h2", {}, "Nos acompañan"),
      h("span", { class: "dim" }, "Marcas que respaldan nuestro trabajo"),
    ),
    h("div", { class: "sponsor-grid" }, ...lista.map(tarjeta)),
  );
}
