import QRCode from "qrcode";
import { supabase } from "../supabase.js";
import {
  h,
  limpiar,
  normPatente,
  PATENTE_RE,
  TEL_RE,
  fmtFecha,
  estadoSeguro,
  ESTADOS,
  plate,
  diasCorto,
} from "../security.js";
import {
  OBLIGATORIOS,
  OPCIONALES,
  chipsServicio,
  leerService,
  camposService,
} from "../servicio.js";
import { logo } from "../branding.js";
import { consumirAviso } from "../sesion.js";
import {
  urlFicha,
  telefonoWhatsApp,
  mensajeCliente,
  urlWhatsApp,
} from "../compartirQR.js";
import { imprimirSticker, TAMANOS } from "../stickerQR.js";
import { abrirImagenService, servicioDesdeVista } from "../imagen.js";

const ORDEN = { vencido: 0, proximo: 1, ok: 2 };

export function renderTaller(root) {
  // El cierre por inactividad lo maneja src/sesion.js (global). Acá solo se reacciona al cierre.
  let enPanel = false;
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((evento) => {
    if (evento === "SIGNED_OUT" && enPanel) setTimeout(init, 0);
  });

  async function init() {
    enPanel = false;
    root.replaceChildren();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return login();
    const { data: ok, error } = await supabase.rpc("es_personal");
    if (error || ok !== true) {
      await supabase.auth.signOut({ scope: "local" });
      return login("Esta cuenta no tiene permisos de personal.");
    }
    enPanel = true;
    panel();
  }

  function login(aviso = consumirAviso()) {
    const email = h("input", {
      type: "email",
      autocomplete: "username",
      maxlength: 120,
    });

    const pass = h("input", {
      type: "password",
      autocomplete: "current-password",
      maxlength: 128,
    });

    const msg = h("p", { class: "msg", role: "alert" }, aviso);

    const btn = h(
      "button",
      {
        class: "btn block",
        type: "submit",
      },
      "Entrar",
    );

    const form = h("form", {});

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (btn.disabled) return;

      btn.disabled = true;
      msg.textContent = "";

      const { error } = await supabase.auth.signInWithPassword({
        email: email.value.trim(),
        password: pass.value,
      });

      pass.value = "";
      btn.disabled = false;

      if (error) {
        msg.textContent = "Email o contraseña incorrectos.";
        return;
      }

      init();
    });

    form.append(
      h("label", {}, "Email"),
      email,
      h("label", {}, "Contraseña"),
      pass,
      btn,
      msg,
    );

    root.replaceChildren(
      h(
        "div",
        { class: "login-wrap" },
        h(
          "section",
          { class: "panel login" },
          logo("big"),
          h("h2", {}, "Acceso del personal"),
          h("p", { class: "dim" }, "Ingresá con tu cuenta del taller."),
          form,
        ),
      ),
    );
  }

  function panel() {
    const f = {};
    const campo = (k, label, attrs = {}, cls = "") => {
      f[k] = h("input", { autocomplete: "off", ...attrs });
      return h("div", { class: cls }, h("label", {}, label), f[k]);
    };
    // Sí/No: en los obligatorios hay que elegir explícitamente (no hay valor por defecto).
    const sino = (k, label, req) => {
      f[k] = h(
        "select",
        {},
        h("option", { value: "" }, req ? "Elegir…" : "Sin dato"),
        h("option", { value: "si" }, "Sí"),
        h("option", { value: "no" }, "No"),
      );
      return h("div", {}, h("label", {}, req ? `${label} *` : label), f[k]);
    };
    f.trabajos = h("textarea", { maxlength: 1000 });
    const msg = h("p", { class: "msg", role: "status" });
    const lista = h("div", { class: "cards" }),
      buscar = h("input", {
        placeholder: "Buscar por patente o cliente…",
        maxlength: 40,
      });
    let filas = [],
      filtro = "todos";

    const st = {
      total: h("strong", {}, "0"),
      ok: h("strong", {}, "0"),
      proximo: h("strong", {}, "0"),
      vencido: h("strong", {}, "0"),
    };
    const stat = (k, label, cls) =>
      h("div", { class: `stat ${cls}` }, st[k], h("span", {}, label));
    const defs = [
      ["todos", "Todos"],
      ["vencido", "Vencidos"],
      ["proximo", "Próximos"],
      ["ok", "Al día"],
    ];
    const chips = defs.map(([k, l]) => {
      const b = h(
        "button",
        { class: `chip${k === filtro ? " active" : ""}`, type: "button" },
        l,
      );
      b.addEventListener("click", () => {
        filtro = k;
        chips.forEach((c, i) => c.classList.toggle("active", defs[i][0] === k));
        pintar();
      });
      return b;
    });

    async function guardar() {
      msg.textContent = "";
      const patente = normPatente(f.patente.value),
        marca = limpiar(f.marca.value, 80);
      const cliente = limpiar(f.cliente.value, 80),
        tel = limpiar(f.tel.value, 20);
      if (!PATENTE_RE.test(patente))
        return (msg.textContent = "Patente inválida.");
      if (marca.length < 2) return (msg.textContent = "Falta marca y modelo.");
      if (tel && !TEL_RE.test(tel))
        return (msg.textContent = "Teléfono inválido.");
      const sv = leerService(f);
      if (sv.error) return (msg.textContent = sv.error);

      const veh = { patente, marca_modelo: marca };
      if (cliente) veh.cliente_nombre = cliente;
      if (tel) veh.cliente_telefono = tel;
      let r = await supabase
        .from("vehiculos")
        .upsert(veh, { onConflict: "patente" });
      if (!r.error)
        r = await supabase.from("services").insert({ patente, ...sv.datos });
      if (r.error)
        return (msg.textContent =
          "No se pudo guardar. Revisá los datos o tu sesión.");
      Object.values(f).forEach((el) => (el.value = ""));
      msg.textContent = "Guardado.";
      await cargar();
      mostrarQR(
        filas.find((x) => x.patente === patente) ?? {
          patente,
          marca_modelo: marca,
          cliente_nombre: cliente || null,
          cliente_telefono: tel || null,
        },
      );
    }

    const prellenar = (v) => {
      f.patente.value = v.patente;
      f.marca.value = v.marca_modelo;
      f.cliente.value = v.cliente_nombre || "";
      f.tel.value = v.cliente_telefono || "";
      f.fecha.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    function pintar() {
      const cuenta = { ok: 0, proximo: 0, vencido: 0 };
      filas.forEach((v) => cuenta[estadoSeguro(v.estado)]++);
      st.total.textContent = filas.length;
      st.ok.textContent = cuenta.ok;
      st.proximo.textContent = cuenta.proximo;
      st.vencido.textContent = cuenta.vencido;
      const q = limpiar(buscar.value, 40).toUpperCase();
      const vis = filas
        .filter(
          (v) =>
            (filtro === "todos" || estadoSeguro(v.estado) === filtro) &&
            (v.patente.includes(q) ||
              (v.cliente_nombre || "").toUpperCase().includes(q)),
        )
        .sort(
          (a, b) =>
            ORDEN[estadoSeguro(a.estado)] - ORDEN[estadoSeguro(b.estado)] ||
            (a.dias_restantes ?? 1e9) - (b.dias_restantes ?? 1e9),
        );
      lista.replaceChildren(
        ...(vis.length
          ? vis.map((v) => {
              const e = estadoSeguro(v.estado);
              return h(
                "article",
                { class: `ticket ${e}` },
                h(
                  "div",
                  { class: "row between" },
                  plate(v.patente),
                  h("span", { class: `badge ${e}` }, ESTADOS[e]),
                ),
                h("p", { class: "modelo" }, v.marca_modelo),
                h("p", { class: "dim" }, v.cliente_nombre || "Sin cliente"),
                v.aceite_motor
                  ? h(
                      "p",
                      { class: "aceite-linea" },
                      h("span", {}, "Aceite"),
                      v.aceite_motor,
                    )
                  : null,
                h(
                  "div",
                  { class: "mini" },
                  h(
                    "div",
                    {},
                    h("span", {}, "Último"),
                    fmtFecha(v.ultimo_service_fecha),
                  ),
                  h(
                    "div",
                    {},
                    h("span", {}, "Próximo"),
                    fmtFecha(v.proxima_fecha),
                  ),
                  h(
                    "div",
                    {},
                    h("span", {}, "Faltan"),
                    diasCorto(v.dias_restantes, e),
                  ),
                ),
                h(
                  "div",
                  { class: "row" },
                  h(
                    "button",
                    {
                      class: "btn sm",
                      type: "button",
                      onclick: () => mostrarFicha(v),
                    },
                    "Ver ficha",
                  ),
                  h(
                    "button",
                    {
                      class: "btn sm sec",
                      type: "button",
                      onclick: () => mostrarQR(v),
                    },
                    "QR",
                  ),
                  h(
                    "button",
                    {
                      class: "btn sm sec",
                      type: "button",
                      onclick: () => prellenar(v),
                    },
                    "Nuevo service",
                  ),
                  h(
                    "button",
                    {
                      class: "btn sm sec",
                      type: "button",
                      onclick: () => editarVehiculo(v),
                    },
                    "Editar",
                  ),
                  h(
                    "button",
                    {
                      class: "btn sm sec peligro",
                      type: "button",
                      onclick: () => eliminarVehiculo(v),
                    },
                    "Eliminar",
                  ),
                ),
              );
            })
          : [h("p", { class: "dim vacio" }, "Sin resultados.")]),
      );
    }

    async function cargar() {
      const { data, error } = await supabase
        .from("vista_estado_vehiculos")
        .select("*")
        .order("patente")
        .limit(1000);
      filas = error ? [] : data;
      if (error) msg.textContent = "No se pudo cargar la lista.";
      pintar();
    }

    async function mostrarQR(v) {
      const url = urlFicha(v.patente);
      const qr = await QRCode.toDataURL(url, { margin: 2, width: 280 });
      const cerrar = () => ov.remove();
      const aviso = h("p", { class: "msg", role: "status" });
      const tel = h("input", {
        type: "tel",
        maxlength: 20,
        autocomplete: "off",
        placeholder: "3546123456",
        value: v.cliente_telefono || "",
      });
      const enLocal =
        ["localhost", "127.0.0.1"].includes(location.hostname) ||
        /^(\d+\.){3}\d+$/.test(location.hostname);

      const enviar = () => {
        const n = telefonoWhatsApp(tel.value);
        if (!n)
          return (aviso.textContent =
            "Teléfono no válido. Usá código de área + número, ej: 3546123456.");
        aviso.textContent = "";
        window.open(
          urlWhatsApp(n, mensajeCliente(v)),
          "_blank",
          "noopener,noreferrer",
        );
      };
      const copiar = async () => {
        try {
          await navigator.clipboard.writeText(url);
          aviso.textContent = "Enlace copiado.";
        } catch {
          aviso.textContent = `No se pudo copiar. Enlace: ${url}`;
        }
      };
      const compartir = async () => {
        try {
          await navigator.share({ text: mensajeCliente(v) });
        } catch {
          /* cancelado */
        }
      };
      const tam = h(
        "select",
        {},
        ...Object.entries(TAMANOS).map(([k, l]) =>
          h("option", { value: k }, l),
        ),
      );
      const cant = h(
        "select",
        {},
        ...[1, 2, 4].map((n) => h("option", { value: String(n) }, String(n))),
      );
      const imprimir = async () => {
        aviso.textContent = "";
        try {
          await imprimirSticker(v, tam.value, cant.value);
        } catch {
          aviso.textContent = "No se pudo preparar la impresión.";
        }
      };

      const ov = h(
        "div",
        { class: "overlay", onclick: cerrar },
        h(
          "div",
          { class: "modal envio", onclick: (e) => e.stopPropagation() },
          h(
            "div",
            { class: "centro" },
            plate(v.patente, true),
            h("img", { src: qr, alt: `QR de ${v.patente}` }),
            h(
              "p",
              { class: "dim" },
              `${v.marca_modelo || ""}${v.cliente_nombre ? ` — ${v.cliente_nombre}` : ""}`,
            ),
          ),
          enLocal
            ? h(
                "p",
                { class: "dim aviso-local" },
                "Estás probando en tu computadora: este enlace y el QR solo funcionan acá. Con la web publicada van a funcionar en cualquier celular.",
              )
            : null,
          h("h4", { class: "seccion" }, "Enviar al cliente"),
          h("label", {}, "WhatsApp del cliente"),
          tel,
          h(
            "button",
            { class: "btn wa block", type: "button", onclick: enviar },
            "Enviar por WhatsApp",
          ),
          h(
            "div",
            { class: "row botones" },
            h(
              "button",
              { class: "btn sm sec", type: "button", onclick: copiar },
              "Copiar enlace",
            ),
            v.ultimo_service_fecha
              ? h(
                  "button",
                  {
                    class: "btn sm sec",
                    type: "button",
                    onclick: () =>
                      abrirImagenService(root, v, servicioDesdeVista(v)),
                  },
                  "Imagen del service",
                )
              : null,
            typeof navigator.share === "function"
              ? h(
                  "button",
                  { class: "btn sm sec", type: "button", onclick: compartir },
                  "Compartir…",
                )
              : null,
          ),
          h(
            "p",
            { class: "dim" },
            "Enviá mensajes solo a clientes que aceptaron recibirlos.",
          ),
          h("h4", { class: "seccion" }, "Imprimir sticker"),
          h(
            "div",
            { class: "grid" },
            h("div", {}, h("label", {}, "Tamaño"), tam),
            h("div", {}, h("label", {}, "Cantidad"), cant),
          ),
          h(
            "button",
            { class: "btn block", type: "button", onclick: imprimir },
            "Imprimir sticker",
          ),
          aviso,
          h(
            "button",
            { class: "btn sm sec", type: "button", onclick: cerrar },
            "Cerrar",
          ),
        ),
      );
      root.append(ov);
    }

    async function mostrarFicha(v) {
      const cerrar = () => ov.remove();
      const cuerpo = h(
        "div",
        {},
        h("p", { class: "dim" }, "Cargando historial…"),
      );
      const ov = h(
        "div",
        { class: "overlay", onclick: cerrar },
        h(
          "div",
          { class: "modal ancho", onclick: (e) => e.stopPropagation() },
          plate(v.patente, true),
          h(
            "p",
            { class: "dim" },
            `${v.marca_modelo} — ${v.cliente_nombre || "Sin cliente"}${v.cliente_telefono ? ` · ${v.cliente_telefono}` : ""}`,
          ),
          h("h3", {}, "Historial de services"),
          cuerpo,
          h(
            "div",
            { class: "row" },
            h(
              "button",
              {
                class: "btn sm",
                type: "button",
                onclick: () => {
                  cerrar();
                  prellenar(v);
                },
              },
              "Nuevo service",
            ),
            h(
              "button",
              {
                class: "btn sm sec",
                type: "button",
                onclick: () => {
                  cerrar();
                  editarVehiculo(v);
                },
              },
              "Editar",
            ),
            h(
              "button",
              {
                class: "btn sm sec peligro",
                type: "button",
                onclick: () => {
                  cerrar();
                  eliminarVehiculo(v);
                },
              },
              "Eliminar",
            ),
            h(
              "button",
              { class: "btn sm sec", type: "button", onclick: cerrar },
              "Cerrar",
            ),
          ),
        ),
      );
      root.append(ov);
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("patente", v.patente)
        .order("fecha", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(200);
      if (error)
        return cuerpo.replaceChildren(
          h("p", { class: "msg" }, "No se pudo cargar el historial."),
        );
      if (!data.length)
        return cuerpo.replaceChildren(
          h("p", { class: "dim" }, "Todavía no hay services registrados."),
        );
      cuerpo.replaceChildren(
        ...data.map((s) =>
          h(
            "div",
            { class: "hist" },
            h(
              "div",
              { class: "row between" },
              h(
                "div",
                { class: "row" },
                h("strong", {}, fmtFecha(s.fecha)),
                h(
                  "span",
                  { class: "dim" },
                  s.km != null ? `${s.km} km` : "km sin registrar",
                ),
              ),
              h(
                "div",
                { class: "row" },
                h(
                  "button",
                  {
                    class: "btn sm sec",
                    type: "button",
                    onclick: () => abrirImagenService(root, v, s),
                  },
                  "Imagen",
                ),
                h(
                  "button",
                  {
                    class: "btn sm sec",
                    type: "button",
                    onclick: () => {
                      cerrar();
                      editarService(v, s);
                    },
                  },
                  "Editar",
                ),
              ),
            ),
            h(
              "p",
              { class: "aceite" },
              h("span", {}, "Aceite de motor"),
              h("strong", {}, s.aceite_motor ?? "—"),
            ),
            chipsServicio(s),
            s.trabajos_realizados ? h("p", {}, s.trabajos_realizados) : null,
            h(
              "p",
              { class: "dim" },
              `Próximo: ${fmtFecha(s.proxima_fecha)}${s.proximo_km != null ? ` / ${s.proximo_km} km` : ""}`,
            ),
          ),
        ),
      );
    }

    function editarVehiculo(v) {
      const cerrar = () => ov.remove();
      const c = {
        patente: h("input", {
          maxlength: 10,
          autocomplete: "off",
          value: v.patente,
        }),
        marca: h("input", {
          maxlength: 80,
          autocomplete: "off",
          value: v.marca_modelo || "",
        }),
        cliente: h("input", {
          maxlength: 80,
          autocomplete: "off",
          value: v.cliente_nombre || "",
        }),
        tel: h("input", {
          type: "tel",
          maxlength: 20,
          autocomplete: "off",
          value: v.cliente_telefono || "",
        }),
      };
      const aviso = h("p", { class: "msg", role: "alert" });
      const avisoPatente = h(
        "p",
        { class: "dim aviso-local" },
        "Al cambiar la patente, los QR y stickers ya entregados con la patente anterior dejan de funcionar. El historial de services se conserva.",
      );
      avisoPatente.hidden = true;
      c.patente.addEventListener("input", () => {
        avisoPatente.hidden = normPatente(c.patente.value) === v.patente;
      });
      const btn = h(
        "button",
        { class: "btn block", type: "button" },
        "Guardar cambios",
      );
      btn.addEventListener("click", async () => {
        aviso.textContent = "";
        const patente = normPatente(c.patente.value),
          marca = limpiar(c.marca.value, 80);
        const cliente = limpiar(c.cliente.value, 80),
          tel = limpiar(c.tel.value, 20);
        if (!PATENTE_RE.test(patente))
          return (aviso.textContent = "Patente inválida.");
        if (marca.length < 2)
          return (aviso.textContent = "Falta marca y modelo.");
        if (tel && !TEL_RE.test(tel))
          return (aviso.textContent = "Teléfono inválido.");
        btn.disabled = true;
        const { data, error } = await supabase
          .from("vehiculos")
          .update({
            patente,
            marca_modelo: marca,
            cliente_nombre: cliente || null,
            cliente_telefono: tel || null,
          })
          .eq("patente", v.patente)
          .select();
        btn.disabled = false;
        if (error)
          return (aviso.textContent =
            error.code === "23505"
              ? "Ya existe un vehículo con esa patente."
              : "No se pudieron guardar los cambios.");
        if (!data?.length)
          return (aviso.textContent =
            "No se pudo modificar: la sesión no tiene permisos o el vehículo ya no existe.");
        cerrar();
        msg.textContent = `Cambios guardados en ${patente}.`;
        await cargar();
      });
      const campoEd = (label, el) => h("div", {}, h("label", {}, label), el);
      const ov = h(
        "div",
        { class: "overlay", onclick: cerrar },
        h(
          "div",
          { class: "modal envio", onclick: (e) => e.stopPropagation() },
          h("h2", {}, "Editar vehículo"),
          campoEd("Patente *", c.patente),
          avisoPatente,
          campoEd("Marca y modelo *", c.marca),
          campoEd("Cliente", c.cliente),
          campoEd("Teléfono", c.tel),
          btn,
          aviso,
          h(
            "button",
            { class: "btn sm sec", type: "button", onclick: cerrar },
            "Cancelar",
          ),
        ),
      );
      root.append(ov);
    }

    async function eliminarVehiculo(v) {
      const { count } = await supabase
        .from("services")
        .select("id", { count: "exact", head: true })
        .eq("patente", v.patente);
      const cerrar = () => ov.remove();
      const aviso = h("p", { class: "msg", role: "alert" });
      const confirmar = h("input", {
        autocomplete: "off",
        maxlength: 10,
        placeholder: v.patente,
      });
      const btn = h(
        "button",
        { class: "btn danger block", type: "button", disabled: true },
        "Eliminar definitivamente",
      );
      confirmar.addEventListener("input", () => {
        btn.disabled = normPatente(confirmar.value) !== v.patente;
      });
      btn.addEventListener("click", async () => {
        if (normPatente(confirmar.value) !== v.patente) return;
        btn.disabled = true;
        const { data, error } = await supabase
          .from("vehiculos")
          .delete()
          .eq("patente", v.patente)
          .select();
        if (error || !data?.length) {
          btn.disabled = false;
          return (aviso.textContent =
            "No se pudo eliminar: revisá tu sesión o intentá de nuevo.");
        }
        cerrar();
        msg.textContent = `Vehículo ${v.patente} eliminado.`;
        await cargar();
      });
      const detalle =
        typeof count === "number"
          ? `${count} service${count === 1 ? "" : "s"} registrado${count === 1 ? "" : "s"}`
          : "todo su historial de services";
      const ov = h(
        "div",
        { class: "overlay", onclick: cerrar },
        h(
          "div",
          { class: "modal envio", onclick: (e) => e.stopPropagation() },
          h("h2", { class: "titulo-peligro" }, "Eliminar vehículo"),
          h(
            "div",
            { class: "centro" },
            plate(v.patente, true),
            h(
              "p",
              { class: "dim" },
              `${v.marca_modelo || ""}${v.cliente_nombre ? ` — ${v.cliente_nombre}` : ""}`,
            ),
          ),
          h(
            "p",
            { class: "aviso-peligro" },
            `Se van a borrar también ${detalle}. Esta acción no se puede deshacer.`,
          ),
          h("label", {}, `Escribí la patente (${v.patente}) para confirmar`),
          confirmar,
          btn,
          aviso,
          h(
            "button",
            { class: "btn sm sec", type: "button", onclick: cerrar },
            "Cancelar",
          ),
        ),
      );
      root.append(ov);
    }

    function editarService(v, s) {
      const cerrar = () => ov.remove();
      const e = {};
      const cuerpo = camposService(e, s);
      const aviso = h("p", { class: "msg", role: "alert" });
      const btn = h(
        "button",
        { class: "btn block", type: "button" },
        "Guardar cambios",
      );
      btn.addEventListener("click", async () => {
        aviso.textContent = "";
        const r = leerService(e);
        if (r.error) return (aviso.textContent = r.error);
        btn.disabled = true;
        const { data, error } = await supabase
          .from("services")
          .update(r.datos)
          .eq("id", s.id)
          .select();
        btn.disabled = false;
        if (error)
          return (aviso.textContent =
            "No se pudieron guardar los cambios. Revisá los datos.");
        if (!data?.length)
          return (aviso.textContent =
            "No se pudo modificar: la sesión no tiene permisos o el service ya no existe.");
        cerrar();
        msg.textContent = `Service del ${fmtFecha(r.datos.fecha)} actualizado.`;
        await cargar();
        mostrarFicha(filas.find((x) => x.patente === v.patente) ?? v);
      });
      const ov = h(
        "div",
        { class: "overlay", onclick: cerrar },
        h(
          "div",
          { class: "modal envio", onclick: (ev) => ev.stopPropagation() },
          h("h2", {}, "Editar service"),
          h("div", { class: "centro" }, plate(v.patente)),
          cuerpo,
          btn,
          aviso,
          h(
            "button",
            {
              class: "btn sm sec",
              type: "button",
              onclick: () => {
                cerrar();
                mostrarFicha(v);
              },
            },
            "Cancelar",
          ),
        ),
      );
      root.append(ov);
    }

    buscar.addEventListener("input", pintar);
    root.replaceChildren(
      h(
        "div",
        { class: "row between pagehead" },
        h(
          "div",
          {},
          h("span", { class: "eyebrow" }, "Panel del taller"),
          h("h1", { class: "headline sm" }, "Vehículos y services"),
        ),
        h(
          "button",
          {
            class: "btn sm sec",
            type: "button",
            onclick: async () => {
              await supabase.auth.signOut({ scope: "local" });
              init();
            },
          },
          "Salir",
        ),
      ),
      h(
        "div",
        { class: "stats" },
        stat("total", "Vehículos", "total"),
        stat("ok", "Al día", "ok"),
        stat("proximo", "Próximos (15 días)", "proximo"),
        stat("vencido", "Vencidos", "vencido"),
      ),
      h(
        "div",
        { class: "cols" },
        h(
          "aside",
          { class: "panel formpanel" },
          h("h2", {}, "Cargar service"),
          h("p", { class: "dim" }, "Los campos con * son obligatorios."),
          h("h4", { class: "seccion" }, "Vehículo y visita"),
          h(
            "div",
            { class: "grid" },
            campo("patente", "Patente *", {
              maxlength: 10,
              placeholder: "AB123CD",
            }),
            campo("marca", "Marca y modelo *", { maxlength: 80 }),
            campo("cliente", "Cliente", { maxlength: 80 }),
            campo("tel", "Teléfono", { maxlength: 20 }),
            campo("km", "Km actual", { type: "number", min: 0, max: 3000000 }),
            campo("fecha", "Fecha del service *", { type: "date" }),
            campo("proxKm", "Próximo (km)", {
              type: "number",
              min: 0,
              max: 3000000,
            }),
            campo("proxFecha", "Próximo (fecha)", { type: "date" }),
          ),
          h("h4", { class: "seccion" }, "Service realizado (obligatorio)"),
          h(
            "p",
            { class: "dim" },
            "Aceite colocado e indicar Sí/No si se cambió cada filtro.",
          ),
          h(
            "div",
            { class: "grid" },
            campo(
              "aceite_motor",
              "Aceite de motor colocado *",
              { maxlength: 80, placeholder: "Ej: 10W40 sintético" },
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
          h(
            "button",
            { class: "btn block", type: "button", onclick: guardar },
            "Guardar y ver QR",
          ),
          msg,
        ),
        h(
          "section",
          { class: "panel listpanel" },
          h(
            "div",
            { class: "row between wrap" },
            h("h2", {}, "Vehículos"),
            h("div", { class: "chips" }, ...chips),
          ),
          buscar,
          lista,
        ),
      ),
    );
    cargar();
  }

  init();
  return () => subscription.unsubscribe();
}
