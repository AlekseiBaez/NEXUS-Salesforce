# Portal de clientes y citas

`index.html` tiene dos portales en una sola página:

- **Portal interno (master):** todos los clientes, el avance de su garantía de citas del mes, todas las citas, altas de clientes y de citas.
- **Portal del cliente:** solo sus citas y un tablero de seguimiento tipo Kanban.

## Cómo funciona

Mismo stack que BIZ2BIZ:

- **Hosting:** Vercel sirve todo el sitio (la web pública y `/portal/`).
- **API:** `api/portal.js` (Vercel Function). El login está programado aquí mismo: contraseñas con scrypt y sesión en una cookie firmada.
- **Base de datos:** Neon (PostgreSQL), conectada con la integración de Vercel (`DATABASE_URL`). Las tablas se crean solas la primera vez.
- **Separación por cliente:** la API solo entrega y deja editar las citas del cliente que inició sesión. El cliente solo cambia los campos de seguimiento.
- Sin API (GitHub Pages o abriendo el archivo) la página funciona en modo demostración.

## Primer uso

1. El primer usuario crea la cuenta de administrador desde la pantalla de entrada.
2. El administrador da de alta a cada cliente con su correo. El portal genera una contraseña temporal y un mensaje para enviarlo por WhatsApp.

Opcional: la variable `SESSION_SECRET` en Vercel fija el secreto de las sesiones. Si no existe, se deriva de `DATABASE_URL`.
