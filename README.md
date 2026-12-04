# Ficha de Service — Lubricentro

Vite + JavaScript + Supabase. Sin frameworks pesados: todo el DOM se arma con `h()` (src/security.js), que nunca usa innerHTML.

## Puesta en marcha
1. Supabase: crear proyecto → SQL Editor → ejecutar `sql/schema.sql`.
2. **Authentication > Providers > Email: desactivar "Allow new users to sign up".** Crear los usuarios del personal a mano (Authentication > Users) y habilitarlos con el INSERT del final de schema.sql.
3. Copiar `.env.example` a `.env` y completar URL y clave **anon** (nunca la service_role).
4. `npm install` y `npm run dev`. Taller: `/#/taller`. Cliente: `/`.
5. Deploy en Vercel (carga `vercel.json` con los headers de seguridad). Cargar las 2 variables en el panel de Vercel.

## Qué protege
- **RLS + permisos revocados a `anon`**: el público no puede leer tablas, solo llamar `consultar_service` (una patente, sin nombre/teléfono).
- **Tabla `staff`**: estar logueado no basta, hay que figurar como personal.
- **Constraints SQL**: formato de patente, largos, km y fechas válidos aunque alguien salte el frontend.
- **Sin SQL injection**: Supabase usa consultas parametrizadas; no se arma SQL con texto del usuario.
- **XSS**: sin innerHTML + CSP estricta (solo scripts propios, conexión solo a Supabase).
- **Sesión**: cierre automático a los 15 min de inactividad, mensajes de error genéricos.
- **QR local** (librería `qrcode`): la patente no se envía a servicios externos.

## Limitaciones a tener en cuenta
- Las patentes tienen formato predecible, así que alguien podría probar muchas. Por eso la consulta pública devuelve solo datos mínimos. Si querés más, activá CAPTCHA (Supabase Auth/Turnstile) o limitá requests desde Cloudflare.
- Activá MFA para las cuentas del personal y usá contraseñas largas.
- Hacé backups (Supabase los ofrece en planes pagos; en el gratuito, exportá periódicamente).
