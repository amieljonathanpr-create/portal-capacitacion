-- Portal de Capacitación – Recepción
-- Pega TODO este archivo en Supabase > SQL Editor y pulsa "Run".
-- Usa tablas con prefijo cap_ para no chocar con otras que ya existan.

create extension if not exists pgcrypto;

create table if not exists cap_usuarios (
  id uuid primary key default gen_random_uuid(),
  carnet text unique not null,
  nombre text not null,
  rol text not null default 'usuario' check (rol in ('usuario','admin')),
  activo boolean not null default true,
  creado timestamptz not null default now()
);

create table if not exists cap_evaluaciones (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  fecha date not null default current_date,
  estado text not null default 'borrador' check (estado in ('borrador','publicada','cerrada')),
  creada timestamptz not null default now()
);

create table if not exists cap_preguntas (
  id uuid primary key default gen_random_uuid(),
  evaluacion_id uuid not null references cap_evaluaciones(id) on delete cascade,
  orden int not null,
  texto text not null,
  foto_url text,
  opciones jsonb not null,          -- lista de textos, ej. ["-25 °C","2 a 8 °C"]
  correcta int not null,            -- posición (0 = A, 1 = B, ...)
  explicacion text
);

create table if not exists cap_resultados (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references cap_usuarios(id) on delete cascade,
  evaluacion_id uuid not null references cap_evaluaciones(id) on delete cascade,
  aciertos int not null,
  total int not null,
  fecha timestamptz not null default now(),
  unique (usuario_id, evaluacion_id)   -- garantiza UN solo intento
);

create table if not exists cap_respuestas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references cap_usuarios(id) on delete cascade,
  evaluacion_id uuid not null references cap_evaluaciones(id) on delete cascade,
  pregunta_id uuid not null references cap_preguntas(id) on delete cascade,
  elegida int not null,
  es_correcta boolean not null,
  fecha timestamptz not null default now(),
  unique (usuario_id, pregunta_id)
);

-- Seguridad: nadie puede leer las tablas directamente desde internet.
-- Solo la app (en el servidor, con la clave service_role) accede a los datos.
alter table cap_usuarios enable row level security;
alter table cap_evaluaciones enable row level security;
alter table cap_preguntas enable row level security;
alter table cap_resultados enable row level security;
alter table cap_respuestas enable row level security;

-- Carpeta pública para las fotos de las preguntas.
insert into storage.buckets (id, name, public)
values ('cap-fotos', 'cap-fotos', true)
on conflict (id) do nothing;

-- Primer administrador. CAMBIA el carnet y el nombre por los tuyos antes de ejecutar.
insert into cap_usuarios (carnet, nombre, rol)
values ('1234567', 'Administrador', 'admin')
on conflict (carnet) do nothing;
