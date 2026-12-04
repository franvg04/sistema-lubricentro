import QRCode from "qrcode";
import { h, fmtFecha, fmtPatente } from "./security.js";
import { TALLER } from "./config.js";
import { rutaOk } from "./branding.js";
import { urlFicha } from "./compartirQR.js";
import { OBLIGATORIOS, OPCIONALES } from "./servicio.js";

const W = 1080,
  M = 56;
const km = (n) => (n == null ? "—" : `${Number(n).toLocaleString("es-AR")} km`);
const cargarImagen = (src) =>
  new Promise((ok) => {
    if (!src) return ok(null);
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });

// Convierte una fila de la vista del vehículo (último service) al formato de un service.
export const servicioDesdeVista = (v) => ({
  fecha: v.ultimo_service_fecha,
  km: v.ultimo_service_km,
  proxima_fecha: v.proxima_fecha,
  proximo_km: v.proximo_km,
  trabajos_realizados: v.trabajos_realizados,
  aceite_motor: v.aceite_motor,
  ...Object.fromEntries(
    [...OBLIGATORIOS, ...OPCIONALES].map(([k]) => [k, v[k]]),
  ),
});

// Dibuja (o solo mide, si paint=false) la tarjeta. Devuelve la altura total.
function componer(ctx, paint, d, H) {
  const { v, s, c, logo, qr } = d;
  const fam = (f) =>
    f === "disp"
      ? '"Barlow Condensed", "Arial Narrow", sans-serif'
      : '"Inter Variable", Inter, system-ui, sans-serif';
  const esp = (px) => {
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${px}px`;
  };
  const medir = (t, peso, px, f, e = 0) => {
    ctx.font = `${peso} ${px}px ${fam(f)}`;
    esp(e);
    return ctx.measureText(t).width;
  };
  const txt = (
    t,
    x,
    y,
    {
      peso = 500,
      px = 28,
      f = "body",
      color = c.t,
      align = "left",
      e = 0,
    } = {},
  ) => {
    if (!paint) return;
    ctx.font = `${peso} ${px}px ${fam(f)}`;
    esp(e);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(t, x, y);
  };
  const ruta = (x, y, w, hh, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + hh, r);
    ctx.arcTo(x + w, y + hh, x, y + hh, r);
    ctx.arcTo(x, y + hh, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const caja = (x, y, w, hh, r, fill, stroke, lw = 2) => {
    if (!paint) return;
    ruta(x, y, w, hh, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  };
  const ajustar = (t, maxW, peso, px, f, min) => {
    let p = px;
    while (p > min && medir(t, peso, p, f) > maxW) p -= 2;
    return p;
  };
  const envolver = (t, maxW, peso, px, f, maxLin) => {
    const out = [];
    let linea = "";
    for (const w of String(t).split(/\s+/).filter(Boolean)) {
      const prueba = linea ? `${linea} ${w}` : w;
      if (medir(prueba, peso, px, f) <= maxW) {
        linea = prueba;
        continue;
      }
      if (linea) out.push(linea);
      linea = w;
      while (linea.length > 1 && medir(linea, peso, px, f) > maxW)
        linea = linea.slice(0, -1);
    }
    if (linea) out.push(linea);
    if (out.length > maxLin) {
      out.length = maxLin;
      let u = out[maxLin - 1];
      while (u && medir(`${u}…`, peso, px, f) > maxW) u = u.slice(0, -1);
      out[maxLin - 1] = `${u}…`;
    }
    return out;
  };
  const franja = (y, hh) => {
    if (!paint) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, W, hh);
    ctx.clip();
    ctx.fillStyle = "#101113";
    ctx.fillRect(0, y, W, hh);
    ctx.fillStyle = c.y;
    for (let x = -hh; x < W + hh; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, y + hh);
      ctx.lineTo(x + 18, y + hh);
      ctx.lineTo(x + 18 + hh, y);
      ctx.lineTo(x + hh, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };
  const icono = (cx, cy, ok) => {
    if (!paint) return;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    if (ok) {
      ctx.fillStyle = c.g;
      ctx.fill();
      ctx.strokeStyle = "#0c0d0f";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 1);
      ctx.lineTo(cx - 2, cy + 7);
      ctx.lineTo(cx + 8, cy - 6);
      ctx.stroke();
    } else {
      ctx.strokeStyle = c.dim;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy);
      ctx.lineTo(cx + 7, cy);
      ctx.stroke();
    }
  };

  if (paint) {
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, W, H);
  }

  // ----- encabezado con logo y franja de seguridad -----
  const lh = 64,
    ratio =
      logo && logo.naturalWidth && logo.naturalHeight
        ? logo.naturalWidth / logo.naturalHeight
        : 1;
  const lw = logo ? Math.min(lh * ratio, 220) : 0;
  if (paint && logo) ctx.drawImage(logo, M, 28, lw, lh);
  const nx = M + (logo ? lw + 22 : 0);
  txt(TALLER.nombre.toUpperCase(), nx, 66, {
    f: "disp",
    peso: 700,
    px: 40,
    e: 1,
  });
  txt((TALLER.subtitulo || "").toUpperCase(), nx, 94, {
    px: 17,
    peso: 600,
    color: c.dim,
    e: 4,
  });
  txt("COMPROBANTE DE SERVICE", W - M, 66, {
    px: 17,
    peso: 600,
    color: c.dim,
    e: 3,
    align: "right",
  });
  franja(120, 14);
  let y = 190;

  // ----- fecha -----
  txt("SERVICE REALIZADO", M, y, { peso: 700, px: 22, e: 5, color: c.y });
  y += 78;
  txt(fmtFecha(s.fecha), M, y, { f: "disp", peso: 700, px: 88 });
  y += 46;

  // ----- patente + modelo -----
  const pw = 360,
    ph = 132;
  if (paint) {
    ruta(M, y, pw, ph, 16);
    ctx.fillStyle = "#f6f6f1";
    ctx.fill();
    ctx.save();
    ruta(M, y, pw, ph, 16);
    ctx.clip();
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(M, y, pw, 36);
    ctx.restore();
    ruta(M, y, pw, ph, 16);
    ctx.strokeStyle = "#0b0b0b";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  txt("ARGENTINA", M + pw / 2, y + 25, {
    px: 15,
    peso: 700,
    color: "#fff",
    align: "center",
    e: 6,
  });
  const pat = fmtPatente(v.patente),
    ppx = ajustar(pat, pw - 40, 700, 84, "disp", 40);
  txt(pat, M + pw / 2, y + 36 + (ph - 36) / 2 + ppx * 0.3, {
    f: "disp",
    peso: 700,
    px: ppx,
    color: "#0b0b0b",
    align: "center",
    e: 3,
  });
  const mx = M + pw + 40,
    lin = envolver(v.marca_modelo || "", W - M - mx, 700, 42, "body", 2);
  const base = y + ph / 2 + 14 - (lin.length - 1) * 25;
  lin.forEach((l, i) => txt(l, mx, base + i * 50, { peso: 700, px: 42 }));
  y += ph + 44;

  // ----- kilometraje y aceite -----
  const kmW = 300,
    gap = 20,
    acW = W - 2 * M - kmW - gap;
  const tile = (x, w, etiqueta, valor) => {
    caja(x, y, w, 132, 16, c.card, c.line);
    txt(etiqueta, x + 24, y + 44, { px: 17, peso: 600, color: c.dim, e: 3 });
    const px = ajustar(valor, w - 48, 700, 54, "disp", 28);
    txt(valor, x + 24, y + 106, { f: "disp", peso: 700, px });
  };
  tile(M, kmW, "KILOMETRAJE", km(s.km));
  tile(M + kmW + gap, acW, "ACEITE DE MOTOR", s.aceite_motor || "—");
  y += 132 + 52;

  // ----- qué se hizo -----
  const obl = new Set(OBLIGATORIOS.map(([k]) => k));
  const items = [...OBLIGATORIOS, ...OPCIONALES]
    .filter(([k]) => typeof s[k] === "boolean")
    .map(([k, l]) => ({ l, ok: s[k], o: obl.has(k) }));
  if (items.length) {
    txt("QUÉ SE HIZO", M, y, { peso: 700, px: 22, e: 5, color: c.y });
    y += 30;
    const colW = (W - 2 * M - 24) / 2,
      rowH = 64;
    items.forEach((it, i) => {
      const x = M + (i % 2) * (colW + 24),
        yy = y + Math.floor(i / 2) * (rowH + 12);
      caja(x, yy, colW, rowH, 14, c.card, c.line);
      icono(x + 36, yy + rowH / 2, it.ok);
      const estado = it.o
        ? it.ok
          ? "Cambiado"
          : "Sin cambio"
        : it.ok
          ? "Realizado"
          : "No realizado";
      const px = ajustar(it.l, colW - 66 - 150, 600, 26, "body", 17);
      txt(it.l, x + 66, yy + rowH / 2 + 9, {
        peso: 600,
        px,
        color: it.ok ? c.t : c.dim,
      });
      txt(estado, x + colW - 22, yy + rowH / 2 + 7, {
        px: 19,
        peso: 600,
        align: "right",
        color: it.ok ? c.g : c.dim,
      });
    });
    y += Math.ceil(items.length / 2) * (rowH + 12) + 40;
  }

  // ----- observaciones -----
  if (s.trabajos_realizados) {
    txt("OBSERVACIONES", M, y, { peso: 700, px: 22, e: 5, color: c.y });
    y += 30;
    const ls = envolver(
        s.trabajos_realizados,
        W - 2 * M - 56,
        400,
        27,
        "body",
        6,
      ),
      ch = ls.length * 40 + 44;
    caja(M, y, W - 2 * M, ch, 16, c.card, c.line);
    ls.forEach((l, i) =>
      txt(l, M + 28, y + 52 + i * 40, { px: 27, peso: 400 }),
    );
    y += ch + 52;
  }

  // ----- próximo service -----
  if (s.proxima_fecha || s.proximo_km != null) {
    caja(M, y, W - 2 * M, 200, 20, c.y);
    txt("PRÓXIMO SERVICE", M + 38, y + 56, {
      peso: 700,
      px: 22,
      e: 5,
      color: "#111",
    });
    const grande = s.proxima_fecha
      ? fmtFecha(s.proxima_fecha)
      : km(s.proximo_km);
    txt(grande, M + 38, y + 148, {
      f: "disp",
      peso: 700,
      px: 88,
      color: "#111",
    });
    if (s.proxima_fecha && s.proximo_km != null)
      txt(`o a los ${km(s.proximo_km)}`, W - M - 38, y + 146, {
        peso: 700,
        px: 34,
        color: "#111",
        align: "right",
      });
    y += 200 + 52;
  }

  // ----- pie: QR y mensaje -----
  const fh = 200;
  if (qr) {
    caja(M, y, fh, fh, 16, "#fff");
    if (paint) ctx.drawImage(qr, M + 12, y + 12, fh - 24, fh - 24);
  }
  const tx = M + (qr ? fh + 36 : 0);
  txt("CONSULTÁ TU FICHA", tx, y + 66, { f: "disp", peso: 700, px: 46 });
  envolver(
    `Escaneá el código o ingresá tu patente en ${location.host}`,
    W - M - tx,
    400,
    26,
    "body",
    3,
  ).forEach((l, i) =>
    txt(l, tx, y + 112 + i * 38, { px: 26, peso: 400, color: c.dim }),
  );
  txt(`Gracias por confiar en ${TALLER.nombre}`, tx, y + fh - 4, {
    px: 21,
    peso: 600,
    color: c.y,
  });
  return y + fh + 56;
}

export async function crearImagenService(v, s) {
  try {
    await Promise.all([
      document.fonts.load('700 48px "Barlow Condensed"'),
      document.fonts.load('600 28px "Inter Variable"'),
      document.fonts.load('400 28px "Inter Variable"'),
    ]);
  } catch {
    /* se dibuja con la tipografía de respaldo */
  }
  const css = getComputedStyle(document.documentElement),
    tomar = (n, d) => css.getPropertyValue(n).trim() || d;
  const c = {
    bg: tomar("--bg", "#0c0d0f"),
    card: tomar("--card", "#16181c"),
    line: tomar("--line2", "#3a3f48"),
    t: tomar("--t", "#f3f0e9"),
    dim: tomar("--dim", "#9a9fa8"),
    y: tomar("--y", "#ff6600"),
    g: tomar("--g", "#3ec27a"),
  };
  const [logo, qr] = await Promise.all([
    cargarImagen(rutaOk(TALLER.logo) ? TALLER.logo : null),
    QRCode.toDataURL(urlFicha(v.patente), { margin: 1, width: 360 }).then(
      cargarImagen,
    ),
  ]);
  const d = { v, s, c, logo, qr };
  const H = Math.ceil(
    componer(document.createElement("canvas").getContext("2d"), false, d, 0),
  );
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  componer(canvas.getContext("2d"), true, d, H);
  const blob = await new Promise((ok, fail) =>
    canvas.toBlob(
      (b) => (b ? ok(b) : fail(new Error("sin imagen"))),
      "image/png",
    ),
  );
  return { blob, dataUrl: canvas.toDataURL("image/png") };
}

// Ventana con la vista previa y las acciones: compartir (celular), descargar y copiar.
export function abrirImagenService(root, v, s) {
  const cerrar = () => ov.remove();
  const aviso = h("p", { class: "msg", role: "status" });
  const vista = h(
    "div",
    { class: "vista-imagen" },
    h("p", { class: "dim" }, "Generando imagen…"),
  );
  const botones = h("div", { class: "row botones" });
  const tip = h("p", { class: "dim" });
  const ov = h(
    "div",
    { class: "overlay", onclick: cerrar },
    h(
      "div",
      { class: "modal envio imagen", onclick: (e) => e.stopPropagation() },
      h("h2", {}, "Imagen del service"),
      vista,
      botones,
      tip,
      aviso,
      h(
        "button",
        { class: "btn sm sec", type: "button", onclick: cerrar },
        "Cerrar",
      ),
    ),
  );
  root.append(ov);

  (async () => {
    try {
      const { blob, dataUrl } = await crearImagenService(v, s);
      const nombre = `service-${v.patente}-${String(s.fecha).replace(/[^0-9-]/g, "")}.png`;
      const archivo = new File([blob], nombre, { type: "image/png" });
      vista.replaceChildren(
        h("img", { src: dataUrl, alt: `Service de ${v.patente}` }),
      );
      const puedeCompartir =
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [archivo] });
      if (puedeCompartir)
        botones.append(
          h(
            "button",
            {
              class: "btn wa",
              type: "button",
              onclick: async () => {
                try {
                  await navigator.share({
                    files: [archivo],
                    title: "Service",
                    text: `Service de tu ${v.marca_modelo || "vehículo"} (${fmtPatente(v.patente)})`,
                  });
                } catch {
                  /* cancelado */
                }
              },
            },
            "Compartir",
          ),
        );
      botones.append(
        h(
          "button",
          {
            class: "btn sm sec",
            type: "button",
            onclick: () => {
              const url = URL.createObjectURL(blob),
                a = document.createElement("a");
              a.href = url;
              a.download = nombre;
              document.body.append(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 10_000);
              aviso.textContent = "Imagen descargada.";
            },
          },
          "Descargar",
        ),
      );
      if (window.ClipboardItem && navigator.clipboard?.write)
        botones.append(
          h(
            "button",
            {
              class: "btn sm sec",
              type: "button",
              onclick: async () => {
                try {
                  await navigator.clipboard.write([
                    new ClipboardItem({ "image/png": blob }),
                  ]);
                  aviso.textContent = "Imagen copiada: pegala en el chat.";
                } catch {
                  aviso.textContent = "No se pudo copiar. Usá Descargar.";
                }
              },
            },
            "Copiar imagen",
          ),
        );
      tip.textContent = puedeCompartir
        ? "Tocá Compartir y elegí WhatsApp: la imagen se adjunta sola."
        : "Descargá o copiá la imagen y pegala en el chat de WhatsApp del cliente.";
    } catch {
      vista.replaceChildren(
        h("p", { class: "msg" }, "No se pudo crear la imagen."),
      );
    }
  })();
}
