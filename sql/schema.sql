- =====================================================================
-- FICHA DE SERVICE — Esquema seguro para Supabase (instalación desde cero)
-- Si ya tenías el esquema anterior CON datos, NO uses este archivo:
-- ejecutá sql/migracion_002_detalle_service.sql y luego sql/migracion_003_editar_patente.sql
-- =====================================================================

-- 1) Personal autorizado. Tener cuenta en Auth NO alcanza: hay que estar acá.
create table if not exists public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.es_personal()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;

-- 2) Tablas con restricciones de validación (defensa a nivel base de datos)
create table if not exists public.vehiculos (
  patente          text primary key check (patente ~ '^[A-Z0-9]{6,7}$'),
  marca_modelo     text not null check (char_length(marca_modelo) between 2 and 80),
  cliente_nombre   text check (char_length(cliente_nombre) <= 80),
  cliente_telefono text check (cliente_telefono ~ '^[0-9+ ()-]{6,20}$'),
  created_at       timestamptz not null default now()
);

create table if not exists public.services (
  id                  uuid primary key default gen_random_uuid(),
  patente             text not null references public.vehiculos(patente) on update cascade on delete cascade,
  fecha               date not null,
  km                  integer check (km between 0 and 3000000),
  trabajos_realizados text check (char_length(trabajos_realizados) <= 1000),
  proximo_km          integer check (proximo_km between 0 and 3000000),
  proxima_fecha       date,
  -- Obligatorios en cada service
  aceite_motor        text    not null check (char_length(aceite_motor) between 2 and 80),
  filtro_aceite       boolean not null,
  filtro_aire         boolean not null,
  filtro_combustible  boolean not null,
  filtro_habitaculo   boolean not null,
  -- Opcionales (null = sin dato)
  engrase             boolean,
  liquido_freno       boolean,
  fluido_hidraulico   boolean,
  transmision         boolean,
  carter              boolean,
  refrigeracion       boolean,
  bateria             boolean,
  created_at          timestamptz not null default now(),
  check (proxima_fecha is null or proxima_fecha >= fecha)
);
create index if not exists idx_services_patente_fecha on public.services (patente, fecha desc);

-- 3) Vista para el personal. security_invoker = respeta RLS de quien consulta.
create or replace view public.vista_estado_vehiculos with (security_invoker = true) as
select v.patente, v.marca_modelo, v.cliente_nombre, v.cliente_telefono,
       s.fecha as ultimo_service_fecha, s.km as ultimo_service_km,
       s.trabajos_realizados, s.proxima_fecha, s.proximo_km,
       (s.proxima_fecha - current_date) as dias_restantes,
       case when s.proxima_fecha is null then 'ok'
            when s.proxima_fecha < current_date then 'vencido'
            when s.proxima_fecha <= current_date + 15 then 'proximo'
            else 'ok' end as estado,
       s.aceite_motor, s.filtro_aceite, s.filtro_aire, s.filtro_combustible, s.filtro_habitaculo,
       s.engrase, s.liquido_freno, s.fluido_hidraulico, s.transmision, s.carter, s.refrigeracion, s.bateria
from public.vehiculos v
left join lateral (
  select * from public.services x where x.patente = v.patente
  order by x.fecha desc, x.created_at desc limit 1) s on true;

-- 4) RLS + permisos mínimos. Supabase da permisos amplios a "anon" por defecto: se revocan.
alter table public.staff     enable row level security;
alter table public.vehiculos enable row level security;
alter table public.services  enable row level security;

revoke all on public.staff, public.vehiculos, public.services, public.vista_estado_vehiculos from anon, authenticated;
grant select, insert, update, delete on public.vehiculos, public.services to authenticated;
grant select on public.vista_estado_vehiculos to authenticated;

-- staff: sin políticas ni permisos -> nadie puede leerla ni modificarla por la API.
create policy "personal gestiona vehiculos" on public.vehiculos
  for all to authenticated using (public.es_personal()) with check (public.es_personal());
create policy "personal gestiona services" on public.services
  for all to authenticated using (public.es_personal()) with check (public.es_personal());

-- 5) Consulta pública: UNA patente exacta. Sin nombre ni teléfono del cliente.
create or replace function public.consultar_service(p_patente text)
returns table (patente text, marca_modelo text, ultimo_service_fecha date, ultimo_service_km integer,
               proxima_fecha date, proximo_km integer, dias_restantes integer, estado text,
               aceite_motor text, filtro_aceite boolean, filtro_aire boolean, filtro_combustible boolean,
               filtro_habitaculo boolean, engrase boolean, liquido_freno boolean, fluido_hidraulico boolean,
               transmision boolean, carter boolean, refrigeracion boolean, bateria boolean)
language sql stable security definer set search_path = public as $$
  select v.patente, v.marca_modelo, s.fecha, s.km, s.proxima_fecha, s.proximo_km,
         (s.proxima_fecha - current_date)::int,
         case when s.proxima_fecha is null then 'ok'
              when s.proxima_fecha < current_date then 'vencido'
              when s.proxima_fecha <= current_date + 15 then 'proximo'
              else 'ok' end,
         s.aceite_motor, s.filtro_aceite, s.filtro_aire, s.filtro_combustible, s.filtro_habitaculo,
         s.engrase, s.liquido_freno, s.fluido_hidraulico, s.transmision, s.carter, s.refrigeracion, s.bateria
  from public.vehiculos v
  left join lateral (
    select * from public.services x where x.patente = v.patente
    order by x.fecha desc, x.created_at desc limit 1) s on true
  where char_length(p_patente) <= 10
    and v.patente = upper(regexp_replace(p_patente, '[^A-Za-z0-9]', '', 'g'));
$$;

revoke all on function public.consultar_service(text) from public;
revoke all on function public.es_personal() from public;
grant execute on function public.consultar_service(text) to anon, authenticated;
grant execute on function public.es_personal() to authenticated;

-- 6) Dar de alta al personal (después de crear el usuario en Authentication > Users):
--   insert into public.staff (user_id) select id from auth.users where email = 'tu@email.com';
