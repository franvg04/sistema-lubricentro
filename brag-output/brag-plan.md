# Brag Plan: Ficha de Service

## Qué es
Una ficha digital para que el lubricentro registre los services y cada persona consulte por patente o QR cuándo le toca volver.

## La idea
Un control que antes quedaba en un papel ahora vive en la patente: ingresás o escaneás, ves el estado y el historial, y coordinás el próximo service desde la misma ficha.

## Rúbrica de planificación
1. **La app:** historial digital de services del vehículo, con consulta pública por patente o QR y un panel privado para el taller.
2. **La frase que engancha:** «¿Cuándo te toca el próximo service?»
3. **El gancho visual:** la patente argentina dentro de una ficha oscura, con estado y progreso resaltados en naranja y verde.
4. **La interfaz a mostrar:** la búsqueda del cliente, la ficha de resultado, el detalle del último service y la acción de contacto. No mostrar el panel privado ni registros reales.
5. **Duración mínima:** 20 segundos permiten contar la consulta y el resultado sin apurar las frases.
6. **Tono:** polished; una pieza breve y segura, con tipografía contundente, ritmo tranquilo y sin humor agregado.
7. **Audio:** base cálida de negocios, dos acentos discretos para el resultado y el cierre; sin voz.
8. **Caption:** «¿Cuándo toca el próximo service? Con Ficha de Service, consultás por patente o QR, ves qué se hizo y coordinás tu turno por WhatsApp.»
9. **Flujo de uso:** ingresar o escanear la patente → consultar el estado y el historial → coordinar el turno por WhatsApp.

## Gancho (primeros 3 segundos)
La pregunta «¿Cuándo te toca el próximo service?» aparece sobre la búsqueda real del sitio. La patente argentina entra en cuadro como el dato que abre la ficha.

## Momentos clave
- Ingresar una patente ficticia o elegir «Escanear QR».
- Ver el estado, los días que faltan y el progreso del ciclo.
- Abrir el historial del último service y cerrar con «Contactar para el próximo service».

## Cierre
Volver a la marca y al texto real del pie del sitio: «Historial digital de tu vehículo».

## Identidad visual
- Fondo: `#0c0d0f`; superficies: `#16181c` y `#1d2025`.
- Texto: `#f3f0e9`; acento: `#ff6600`; estado positivo: `#3ec27a`.
- Tipografía de títulos: Barlow Condensed. Texto: Inter Variable.
- Recurso principal: ficha de service con patente argentina, borde de estado y barra de progreso.

## Tono y formato
- Preset: polished.
- Dirección: una pieza de producto clara, con carácter de taller y sin promesas nuevas.
- Formato: landscape — 1920×1080, 30 fps.
- Duración: 20 segundos.

## Datos de demostración
La patente `AB123CD`, las fechas, el kilometraje y el service de ejemplo son ficticios. No se consulta Supabase ni se muestran nombres, teléfonos, URL reales o filas de clientes.

## Música y sonido
- Rol: base cálida y limpia; dos acentos de interfaz en momentos clave.
- Música: `happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`, a volumen bajo con entrada y salida suaves.
- Guía de cues: preset incluido, 109.96 BPM. Revelación del estado cerca de 8.74 s; CTA cerca de 17.47 s. Sincronizar como guía, manteniendo las frases legibles.
- Audio reactivo: el diagnóstico local confirmó que faltan FFmpeg y FFprobe. Si no se instalan, se omite la extracción y se mantiene la mezcla musical sencilla.
- SFX: escasos, suaves y ligados a la escritura, la consulta y el cierre; sin sonidos estridentes.
- Regla de mezcla: música y efectos por debajo de la lectura visual; sin voz ni narración.

## Storyboard

### Escena 1 — La pregunta — 3 s
La búsqueda real del cliente ocupa el cuadro. Entra el título «¿Cuándo te toca el próximo service?» con el ritmo y la grilla sutiles del sitio.
Interacción: ninguna.
Audio: la música abre con suavidad; un acento bajo acompaña el título.
Transición: corte limpio hacia el campo de patente.

### Escena 2 — Una patente — 4 s
Se escribe `AB123CD` en el campo real y el cursor pulsa «Consultar». «Escanear QR» permanece visible como segunda forma de entrar.
Interacción: escritura y clic simulados sobre controles que existen en el sitio.
Audio: pocos toques de teclado y un clic suave; no sincronizar cada carácter.
Transición: el resultado reemplaza la búsqueda.

### Escena 3 — Estado a la vista — 4 s
Entra una ficha de ejemplo con la chapa `AB 123 CD`, el estado «Próximo», «Faltan 30 días para tu próximo service» y una barra de progreso. Mantener visible la marca «Datos de ejemplo».
Interacción: resultado único, sin secuencia rápida de texto.
Audio: acento suave de confirmación cerca de 8.74 s.
Transición: acercamiento corto al detalle.

### Escena 4 — El último service — 4 s
La ficha abre «Qué se hizo en el último service». Mostrar etiquetas existentes como «Aceite de motor» y «Filtro de aceite», más fecha y kilometraje ficticios, todos dentro del ejemplo marcado.
Interacción: se amplía la ficha; los datos aparecen juntos y quedan visibles para leer.
Audio: la música sostiene la escena sin nuevos golpes.
Transición: la ficha se desplaza para dejar lugar al contacto.

### Escena 5 — Próximo paso — 5 s
Entra el botón real «Contactar para el próximo service». Mostrar la identidad «Ficha de Service» y el texto real «Historial digital de tu vehículo» en el cierre.
Interacción: un clic simulado en el CTA, sin URL ni número visibles. Es una acción configurable en el producto.
Audio: un acento cálido cerca de 17.47 s y salida suave de la música.
Transición: cierre a marca.

**Suma:** 3 + 4 + 4 + 4 + 5 = 20 segundos.
