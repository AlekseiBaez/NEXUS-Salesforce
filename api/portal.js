// Vercel Function: /api/portal?a=<acción>
// La base la conecta la integración de Neon en Vercel (variable DATABASE_URL).
import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
import { makeHandler } from './_core.js';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const secret = process.env.SESSION_SECRET || crypto.createHash('sha256').update('nexus-portal:' + (url || '')).digest('hex');

export default makeHandler(url ? neon(url) : null, secret);
