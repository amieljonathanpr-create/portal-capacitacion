# Portal de Capacitación – Recepción

## Paso 1. Crear las tablas en Supabase
1. Entra a supabase.com > tu proyecto > **SQL Editor** > New query.
2. Abre el archivo `supabase.sql`. ANTES de ejecutarlo, cambia al final el carnet `1234567` y el nombre `Administrador` por los tuyos (así podrás entrar como administrador).
3. Pega todo y pulsa **Run**. Debe decir "Success".

## Paso 2. Copiar 2 datos de Supabase
En Supabase > **Project Settings > API** (o "API Keys"):
- **Project URL** (empieza con https://...supabase.co)
- **service_role key** (secreta, no la compartas con nadie)

## Paso 3. Subir el proyecto a GitHub
1. En github.com pulsa **+ > New repository**, nombre `portal-capacitacion`, Create.
2. Pulsa **uploading an existing file** y arrastra el CONTENIDO de la carpeta (carpetas `app`, `lib` y los archivos `package.json`, `next.config.mjs`, `jsconfig.json`, `.gitignore`, `supabase.sql`). Commit changes.

## Paso 4. Publicar en Vercel
1. Vercel > Add New > **Project** > importa `portal-capacitacion`.
2. Antes de Deploy, abre **Environment Variables** y agrega:
   - `SUPABASE_URL` = tu Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = tu service_role key
   - `SESSION_SECRET` = cualquier texto largo y aleatorio (20+ caracteres)
3. Pulsa **Deploy** y abre la dirección en tu celular.

## Uso
- Entra con tu carnet de administrador > Panel de administración.
- **Personal**: carga la lista (pega desde Excel: carnet y nombre).
- **Crear evaluación**: 3 preguntas, foto opcional, marca la correcta, publica.
- Cada persona tiene UN solo intento y ve sus errores al finalizar.
