# Portal de clientes y citas

`index.html` tiene dos portales en una sola página:

- **Portal interno (master):** todos los clientes, el avance de su garantía de citas del mes, todas las citas, altas de clientes y de citas.
- **Portal del cliente:** solo sus citas y un tablero de seguimiento tipo Kanban.

## Cómo funciona

- La página se publica con GitHub Pages en `/portal/`.
- Login y base de datos: Supabase (`supabase/schema.sql`). Las reglas de la base hacen que cada cliente solo vea lo suyo.
- `config.js` lleva la URL y la llave pública del proyecto de Supabase. Si está vacío, la página funciona en modo demostración con datos de ejemplo.
- El primer usuario que entra (con "Primera vez del administrador") queda como master. Después, cada cliente se da de alta desde el portal interno y recibe una contraseña temporal.

## Configurar Supabase (una sola vez)

1. Crear el proyecto en supabase.com.
2. SQL Editor: pegar `supabase/schema.sql` y correrlo.
3. Authentication > Sign In / Providers > Email: apagar "Confirm email".
4. Copiar la Project URL y la llave pública (anon o publishable) a `config.js`.
