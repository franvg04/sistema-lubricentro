import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./styles.css";
import { h } from "./security.js";
import { TALLER } from "./config.js";
import { logo } from "./branding.js";
import { renderCliente } from "./views/cliente.js";
import { renderTaller } from "./views/taller.js";
import { vigilarSesion } from "./sesion.js";

const app = document.getElementById("app");
document.title = TALLER.nombre;
let cleanup = null;

function route() {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
  const hash = location.hash || "#/";
  const esTaller = hash.startsWith("#/taller");
  const main = h("main");
  app.replaceChildren(
    h(
      "header",
      { class: "top" },
      h(
        "a",
        { class: "brand", href: "#/" },
        logo(),
        h(
          "span",
          {},
          h("strong", {}, TALLER.nombre),
          h("small", {}, TALLER.subtitulo),
        ),
      ),
      h(
        "nav",
        { class: "tabs" },
        h("a", { href: "#/", class: esTaller ? "" : "active" }, "Cliente"),
        h("a", { href: "#/taller", class: esTaller ? "active" : "" }, "Taller"),
      ),
    ),
    main,
    h(
      "footer",
      { class: "foot" },
      `${TALLER.nombre} · Historial digital de tu vehículo`,
    ),
  );
  if (esTaller) cleanup = renderTaller(main);
  else {
    const m = hash.match(/^#\/c\/([A-Za-z0-9]{1,10})$/);
    cleanup = renderCliente(main, m ? m[1] : null);
  }
}
window.addEventListener("hashchange", route);
vigilarSesion();
route();
