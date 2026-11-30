# Portal de clientes y citas

Prototipo en `index.html`: portal interno (master) y portal por cliente con tablero de seguimiento.
Hoy funciona con datos de ejemplo guardados en el navegador.

## Arquitectura propuesta

- **Frontend:** esta misma página, publicada en GitHub Pages en `/portal/`.
- **Datos y login:** Supabase (Postgres + Auth). Plan gratuito para empezar.
- **Separación por cliente:** políticas RLS en la base (`supabase/schema.sql`). Un cliente solo puede leer y editar sus citas, aunque manipule la página.
- **Alta de usuarios:** el equipo Nexus da de alta al cliente y Supabase le envía un enlace de acceso por correo. No hay registro abierto.

## Siguiente paso

1. Crear el proyecto en Supabase y correr `supabase/schema.sql`.
2. Conectar la página con la llave pública del proyecto y cambiar el login de ejemplo por el de correo.
