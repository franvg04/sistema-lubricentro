import jsQR from "jsqr";
import { chipsServicio } from "../servicio.js";
import { sponsors } from "../branding.js";
import { supabase } from "../supabase.js";
import {
  h,
  normPatente,
  PATENTE_RE,
  fmtFecha,
  estadoSeguro,
  ESTADOS,
  textoDias,
  crearLimitador,
  plate,
} from "../security.js";

const permitido = crearLimitador(8, 60_000);

// Número del lubricentro en formato internacional, solo dígitos (ej: 5491123456789).
const WA_NUMERO = String(import.meta.env.VITE_WHATSAPP_NUMBER ?? "").replace(
  /\D/g,
  "",
);

function botonWhatsApp(d) {
  if (!/^\d{10,15}$/.test(WA_NUMERO)) return null; // sin número configurado, no se muestra
  const partes = [
    `Hola! Quiero coordinar el próximo service de mi ${d.marca_modelo} (patente ${d.patente}).`,
  ];
  if (d.ultimo_service_fecha)
    partes.push(
      `Mi último service fue el ${fmtFecha(d.ultimo_service_fecha)}.`,
    );
  if (d.proxima_fecha)
    partes.push(
      `El próximo estaba previsto para el ${fmtFecha(d.proxima_fecha)}.`,
    );
  partes.push("¿Qué días y horarios tienen disponibles?");
  const url = `https://wa.me/${WA_NUMERO}?text=${encodeURIComponent(partes.join(" "))}`;
  return h(
    "a",
    {
      class: "btn wa block",
      href: url,
      target: "_blank",
      rel: "noopener noreferrer",
    },
    "Contactar para el próximo service",
  );
}

function porcentaje(d) {
  if (!d.ultimo_service_fecha || !d.proxima_fecha) return null;
  const a = new Date(`${d.ultimo_service_fecha}T00:00:00`),
    b = new Date(`${d.proxima_fecha}T00:00:00`);
  const total = b - a;
  if (!(total > 0)) return 100;
  return Math.max(
    0,
    Math.min(100, Math.round(((Date.now() - a) / total) * 100)),
  );
}

const tile = (k, v) =>
  h("div", { class: "tile" }, h("span", {}, k), h("strong", {}, v));

const pasos = () =>
  h(
    "section",
    { class: "panel info" },
    h("h2", {}, "Cómo funciona"),
    h(
      "ol",
      { class: "steps" },
      ...[
        [
          "Ingresá tu patente",
          "O escaneá el QR que te dieron en el lubricentro.",
        ],
        [
          "Mirá tu estado",
          "Te mostramos cuánto falta para tu próximo service.",
        ],
        ["Coordiná tu turno", "Escribinos por WhatsApp con un solo toque."],
      ].map(([t, s], i) =>
        h(
          "li",
          {},
          h("span", { class: "n" }, String(i + 1)),
          h("div", {}, h("strong", {}, t), h("p", { class: "dim" }, s)),
        ),
      ),
    ),
    h("h2", {}, "Por qué hacerlo a tiempo"),
    h(
      "div",
      { class: "benefits" },
      ...[
        [
          "Motor protegido",
          "Aceite y filtros al día alargan la vida útil del motor.",
        ],
        ["Menos gastos", "Prevenir casi siempre sale más barato que reparar."],
        ["Más seguridad", "Un auto en regla responde y frena mejor."],
        ["Mejor reventa", "Un historial de services suma valor al vehículo."],
      ].map(([t, s]) =>
        h(
          "div",
          { class: "benefit" },
          h("strong", {}, t),
          h("p", { class: "dim" }, s),
        ),
      ),
    ),
  );

export function renderCliente(root, patenteInicial) {
  let stream = null,
    scanning = false;
  const input = h("input", {
    class: "plate-input",
    type: "text",
    maxlength: 10,
    autocomplete: "off",
    placeholder: "AB123CD",
    id: "pat",
  });
  const msg = h("p", { class: "msg", role: "status" });
  const out = h("div", { class: "out" }, pasos());
  const video = h("video", { playsinline: true, muted: true });
  video.hidden = true;

  async function consultar(raw) {
    const p = normPatente(raw);
    out.replaceChildren(pasos());
    msg.textContent = "";
    if (!PATENTE_RE.test(p)) {
      msg.textContent = "Patente inválida. Ejemplo: AB123CD";
      return;
    }
    if (!permitido()) {
      msg.textContent = "Demasiadas consultas. Esperá un minuto.";
      return;
    }
    const { data, error } = await supabase.rpc("consultar_service", {
      p_patente: p,
    });
    if (error) {
      msg.textContent =
        "No pudimos consultar en este momento. Probá más tarde.";
      return;
    }
    if (!data?.length) {
      msg.textContent =
        "No encontramos esa patente. Consultá en el lubricentro.";
      return;
    }
    const d = data[0],
      e = estadoSeguro(d.estado),
      pct = porcentaje(d);
    out.replaceChildren(
      h(
        "section",
        { class: `ficha ${e}` },
        h(
          "div",
          { class: "row between wrap" },
          plate(d.patente, true),
          h("span", { class: `badge ${e}` }, ESTADOS[e]),
        ),
        h("p", { class: "modelo" }, d.marca_modelo),
        h("h3", { class: `estado ${e}` }, textoDias(d.dias_restantes, e)),
        pct === null
          ? null
          : h(
              "div",
              { class: "prog" },
              h("progress", { max: 100, value: pct }),
              h(
                "div",
                { class: "row between" },
                h("span", {}, fmtFecha(d.ultimo_service_fecha)),
                h("span", {}, `${pct}% del ciclo`),
                h("span", {}, fmtFecha(d.proxima_fecha)),
              ),
            ),
        h(
          "div",
          { class: "tiles" },
          tile("Último service", fmtFecha(d.ultimo_service_fecha)),
          tile("Km del último", d.ultimo_service_km ?? "—"),
          tile("Próxima fecha", fmtFecha(d.proxima_fecha)),
          tile("Próximo km", d.proximo_km ?? "—"),
        ),
        d.aceite_motor == null
          ? null
          : h(
              "div",
              { class: "detalle" },
              h("h3", {}, "Qué se hizo en el último service"),
              h(
                "p",
                { class: "aceite" },
                h("span", {}, "Aceite de motor"),
                h("strong", {}, d.aceite_motor),
              ),
              chipsServicio(d),
            ),
        botonWhatsApp(d),
      ),
    );
  }

  const extraer = (txt) => {
    const m = String(txt).match(/#\/c\/([A-Za-z0-9]{1,10})\s*$/);
    return normPatente(m ? m[1] : txt);
  };

  function parar() {
    scanning = false;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.hidden = true;
  }

  async function escanear() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
    } catch {
      msg.textContent = "No se pudo usar la cámara. Ingresá la patente a mano.";
      return;
    }
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    scanning = true;
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d", { willReadFrequently: true });
    const tick = () => {
      if (!scanning) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(img.data, img.width, img.height);
        if (code?.data) {
          const p = extraer(code.data);
          input.value = p;
          parar();
          consultar(p);
          return;
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  root.append(
    h(
      "div",
      { class: "hero" },
      h(
        "section",
        { class: "panel search" },
        h("span", { class: "eyebrow" }, "Historial digital"),
        h("h1", { class: "headline" }, "¿Cuándo te toca el próximo service?"),
        h(
          "p",
          { class: "dim" },
          "Ingresá tu patente y enterate al instante cuánto falta, qué se hizo la última vez y cómo coordinar tu turno.",
        ),
        h("label", { for: "pat" }, "Tu patente"),
        input,
        h(
          "div",
          { class: "row" },
          h(
            "button",
            {
              class: "btn grow",
              type: "button",
              onclick: () => consultar(input.value),
            },
            "Consultar",
          ),
          h(
            "button",
            { class: "btn sec grow", type: "button", onclick: escanear },
            "Escanear QR",
          ),
        ),
        video,
        msg,
      ),
      out,
    ),
  );
  const sp = sponsors();
  if (sp) root.append(sp);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") consultar(input.value);
  });
  if (patenteInicial) {
    input.value = normPatente(patenteInicial);
    consultar(input.value);
  }
  return parar;
}
