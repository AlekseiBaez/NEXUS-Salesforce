// Vercel Function: /api/contacto (formulario de la web pública).
// Guarda cada solicitud en Neon. Si existen RESEND_API_KEY y CONTACT_TO, además manda un correo.
import { neon } from '@neondatabase/serverless';
import { makeContacto } from './_core.js';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
export default makeContacto(url ? neon(url) : null);
