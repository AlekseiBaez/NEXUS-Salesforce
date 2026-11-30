// Lógica del portal: login propio, sesiones con cookie firmada y datos separados por cliente.
// La usa api/portal.js con la base Neon (PostgreSQL) que conecta la integración de Vercel.
import crypto from 'node:crypto';

const COOKIE = 'nx_sesion';
const DIAS = 30;
const ESTADOS = ['Agendada', 'Confirmada', 'Realizada', 'No efectiva', 'Reagendada', 'Cancelada'];
const ETAPAS = ['prospecto', 'agendada', 'realizada', 'propuesta', 'negociacion', 'ganado', 'perdido'];

async function initLeads(sql) {
  await sql`create table if not exists leads (
    id bigserial primary key, nombre text, puesto text, empresa text, whatsapp text, servicios text,
    ciudad text, cobertura text, modalidad text, vendedor text, creado timestamptz default now())`;
}

// Formulario de la web pública: guarda la solicitud en Neon y, si Resend está configurado, avisa por correo.
export function makeContacto(sql) {
  let ready = null;
  const t = (x, n = 300) => String(x ?? '').trim().slice(0, n);
  return async function handler(req, res) {
    try {
      if (req.method !== 'POST') return send(res, 405, { error: 'Usa POST' });
      if (!sql) return send(res, 503, { error: 'nodb' });
      const b = req.body || {};
      if (b.web) return send(res, 200, { ok: true }); // campo trampa para bots
      const d = { nombre: t(b.name, 120), puesto: t(b.role, 80), empresa: t(b.company, 160), whatsapp: t(b.phone, 40),
        servicios: t(b.services, 400), ciudad: t(b.city, 80), cobertura: t(b.coverage, 80), modalidad: t(b.mode, 40), vendedor: t(b.seller, 10) };
      if (!d.nombre || !d.empresa || !d.whatsapp) return send(res, 400, { error: 'Faltan datos.' });
      await (ready ??= initLeads(sql).catch((e) => { ready = null; throw e; }));
      await sql`insert into leads (nombre, puesto, empresa, whatsapp, servicios, ciudad, cobertura, modalidad, vendedor)
        values (${d.nombre}, ${d.puesto}, ${d.empresa}, ${d.whatsapp}, ${d.servicios}, ${d.ciudad}, ${d.cobertura}, ${d.modalidad}, ${d.vendedor})`;
      let correo = false;
      const key = process.env.RESEND_API_KEY, to = process.env.CONTACT_TO;
      if (key && to) {
        const esc = (x) => x.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        const filas = [['Nombre', d.nombre], ['Puesto', d.puesto], ['Empresa', d.empresa], ['WhatsApp', d.whatsapp], ['Servicios', d.servicios],
          ['Ciudad', d.ciudad], ['Cobertura', d.cobertura], ['Modalidad', d.modalidad], ['¿Tiene vendedor?', d.vendedor]];
        try {
          const r = await fetch('https://api.resend.com/emails', {
            method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              from: process.env.CONTACT_FROM || 'Nexus <onboarding@resend.dev>', to: to.split(',').map((x) => x.trim()),
              subject: `Nueva solicitud: ${d.empresa} (${d.ciudad || 'sin ciudad'})`,
              html: '<table cellpadding="6">' + filas.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v || '—')}</td></tr>`).join('') + '</table>',
            }),
          });
          correo = r.ok;
          if (!r.ok) console.error('Resend', r.status, await r.text());
        } catch (e) { console.error('Resend', e); }
      }
      send(res, 200, { ok: true, correo });
    } catch (e) { console.error(e); send(res, 500, { error: 'Error del servidor' }); }
  };
}

export function makeHandler(sql, secret) {
  let ready = null;

  async function init() {
    await initLeads(sql);
    await sql`create table if not exists clientes (
      id uuid primary key default gen_random_uuid(),
      empresa text not null, contacto text, puesto text, email text, whatsapp text, ciudad text, modalidad text,
      inicio date default current_date, estado text default 'Activo', citas_garantizadas int default 5,
      creado timestamptz default now())`;
    await sql`create table if not exists usuarios (
      id uuid primary key default gen_random_uuid(),
      email text unique not null, pass text not null,
      rol text not null check (rol in ('master','cliente')),
      cliente_id uuid references clientes on delete cascade,
      creado timestamptz default now())`;
    await sql`create table if not exists citas (
      id uuid primary key default gen_random_uuid(),
      cliente_id uuid not null references clientes on delete cascade,
      origen text not null default 'nexus',
      fecha date, hora time, prospecto text not null, contacto text, puesto text, telefono text, ciudad text,
      modalidad text, estado text, ejecutivo text,
      etapa text not null default 'agendada', valor numeric default 0, proximo text, fecha_seg date, notas text,
      creado timestamptz default now(), actualizado timestamptz default now())`;
    await sql`create index if not exists citas_cliente on citas (cliente_id, fecha)`;
    await sql`alter table citas add column if not exists direccion text`;
    await sql`create table if not exists historial (
      id bigserial primary key,
      cita_id uuid not null references citas on delete cascade,
      autor uuid, fecha date default current_date, texto text not null,
      creado timestamptz default now())`;
  }

  // ---- contraseñas y sesión ----
  const hash = (p) => {
    const salt = crypto.randomBytes(16).toString('hex');
    return salt + ':' + crypto.scryptSync(p, salt, 64).toString('hex');
  };
  const verify = (p, h) => {
    const [salt, k] = String(h).split(':');
    if (!salt || !k) return false;
    const a = crypto.scryptSync(p, salt, 64), b = Buffer.from(k, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };
  const sign = (s) => crypto.createHmac('sha256', secret).update(s).digest('base64url');
  const makeToken = (uid) => {
    const body = Buffer.from(JSON.stringify({ uid, exp: Date.now() + DIAS * 864e5 })).toString('base64url');
    return body + '.' + sign(body);
  };
  const readToken = (t) => {
    if (!t || !t.includes('.')) return null;
    const [body, mac] = t.split('.');
    const good = sign(body);
    if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
    try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() ? p.uid : null; } catch { return null; }
  };
  const getCookie = (req) => {
    const m = String(req.headers.cookie || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'));
    return m ? decodeURIComponent(m[1]) : null;
  };
  const setCookie = (res, val, maxAge) => {
    const secure = process.env.VERCEL ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${COOKIE}=${val}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`);
  };
  const genPass = () => 'Nx-' + Array.from(crypto.randomBytes(8), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  const clean = (e) => String(e || '').trim().toLowerCase();
  const nz = (x) => (x === '' || x === undefined ? null : x);
  const txt = (x, n = 2000) => (x == null ? null : String(x).slice(0, n));

  async function currentUser(req) {
    const uid = readToken(getCookie(req));
    if (!uid) return null;
    const r = await sql`select u.id, u.email, u.rol, u.cliente_id, c.contacto
      from usuarios u left join clientes c on c.id = u.cliente_id where u.id = ${uid}`;
    return r[0] || null;
  }
  const pub = (u) => u && { email: u.email, rol: u.rol, cliente_id: u.cliente_id, nombre: u.contacto || u.email };

  async function selectCitas(clienteId) {
    // El filtro va como parámetro: null = todas (solo master llega aquí con null)
    return sql`select id, cliente_id, origen, to_char(fecha,'YYYY-MM-DD') fecha, to_char(hora,'HH24:MI') hora,
      prospecto, contacto, puesto, telefono, ciudad, modalidad, direccion, estado, ejecutivo, etapa, valor::float valor,
      proximo, to_char(fecha_seg,'YYYY-MM-DD') fecha_seg, notas
      from citas where (${clienteId}::uuid is null or cliente_id = ${clienteId}::uuid)`;
  }

  async function addHist(citaId, autor, list) {
    for (const t of (Array.isArray(list) ? list : []).slice(0, 10)) {
      await sql`insert into historial (cita_id, autor, texto) values (${citaId}, ${autor}, ${txt(t, 300)})`;
    }
  }

  async function canTouch(u, citaId) {
    const r = await sql`select cliente_id, origen from citas where id = ${citaId}`;
    if (!r[0]) return null;
    if (u.rol === 'master' || r[0].cliente_id === u.cliente_id) return r[0];
    return null;
  }

  // ---- acciones ----
  const actions = {
    async me(req, u) {
      const n = await sql`select count(*)::int n from usuarios`;
      return { user: pub(u), needsSetup: n[0].n === 0 };
    },
    async setup(req, u, b, res) {
      const n = await sql`select count(*)::int n from usuarios`;
      if (n[0].n > 0) throw httpErr(403, 'El administrador ya existe. Entra con tu correo y contraseña.');
      const email = clean(b.email);
      if (!email.includes('@') || String(b.password || '').length < 8) throw httpErr(400, 'Escribe tu correo y una contraseña de al menos 8 caracteres.');
      const r = await sql`insert into usuarios (email, pass, rol) values (${email}, ${hash(b.password)}, 'master') returning id`;
      setCookie(res, makeToken(r[0].id), DIAS * 86400);
      return { user: { email, rol: 'master', cliente_id: null, nombre: email } };
    },
    async login(req, u, b, res) {
      const r = await sql`select u.id, u.email, u.pass, u.rol, u.cliente_id, c.contacto
        from usuarios u left join clientes c on c.id = u.cliente_id where u.email = ${clean(b.email)}`;
      if (!r[0] || !verify(String(b.password || ''), r[0].pass)) throw httpErr(401, 'Correo o contraseña incorrectos.');
      setCookie(res, makeToken(r[0].id), DIAS * 86400);
      return { user: pub(r[0]) };
    },
    async logout(req, u, b, res) { setCookie(res, '', 0); return { ok: true }; },
    async password(req, u, b) {
      need(u);
      if (String(b.password || '').length < 8) throw httpErr(400, 'Usa al menos 8 caracteres.');
      await sql`update usuarios set pass = ${hash(b.password)} where id = ${u.id}`;
      return { ok: true };
    },
    async data(req, u) {
      need(u);
      const cid = u.rol === 'master' ? null : u.cliente_id;
      const clientes = cid
        ? await sql`select id, empresa, contacto, puesto, email, whatsapp, ciudad, modalidad, to_char(inicio,'YYYY-MM-DD') inicio, estado from clientes where id = ${cid}`
        : await sql`select id, empresa, contacto, puesto, email, whatsapp, ciudad, modalidad, to_char(inicio,'YYYY-MM-DD') inicio, estado from clientes order by empresa`;
      const citas = await selectCitas(cid);
      const historial = cid
        ? await sql`select h.cita_id, to_char(h.fecha,'YYYY-MM-DD') fecha, h.texto from historial h join citas c on c.id = h.cita_id where c.cliente_id = ${cid} order by h.id`
        : await sql`select cita_id, to_char(fecha,'YYYY-MM-DD') fecha, texto from historial order by id`;
      return { clientes, citas, historial };
    },
    async leads(req, u) {
      need(u, 'master');
      const leads = await sql`select id, to_char(creado at time zone 'America/Mexico_City','YYYY-MM-DD HH24:MI') creado,
        nombre, puesto, empresa, whatsapp, servicios, ciudad, cobertura, modalidad, vendedor from leads order by id desc limit 500`;
      return { leads };
    },
    async cliente(req, u, b) {
      need(u, 'master');
      const email = clean(b.email);
      if (!b.empresa || !email.includes('@')) throw httpErr(400, 'Empresa y correo son obligatorios.');
      const ya = await sql`select 1 from usuarios where email = ${email}`;
      if (ya[0]) throw httpErr(409, 'Ese correo ya tiene acceso al portal.');
      const c = await sql`insert into clientes (empresa, contacto, email, whatsapp, ciudad, modalidad)
        values (${txt(b.empresa, 200)}, ${txt(b.contacto, 200)}, ${email}, ${txt(b.whatsapp, 50)}, ${txt(b.ciudad, 100)}, ${txt(b.modalidad, 50)}) returning id`;
      const pass = genPass();
      await sql`insert into usuarios (email, pass, rol, cliente_id) values (${email}, ${hash(pass)}, 'cliente', ${c[0].id})`;
      return { id: c[0].id, email, pass };
    },
    async cita(req, u, b) {
      need(u);
      const m = u.rol === 'master';
      const clienteId = m ? b.cliente_id : u.cliente_id;
      if (!clienteId || !b.prospecto) throw httpErr(400, 'Falta el cliente o la empresa del prospecto.');
      const estado = m ? (ESTADOS.includes(b.estado) ? b.estado : 'Agendada') : null;
      const r = await sql`insert into citas (cliente_id, origen, fecha, hora, prospecto, contacto, puesto, telefono, ciudad, modalidad, direccion, estado, ejecutivo, etapa, notas)
        values (${clienteId}, ${m ? 'nexus' : 'cliente'}, ${m ? nz(b.fecha) : null}, ${m ? nz(b.hora) : null}, ${txt(b.prospecto, 200)},
          ${txt(b.contacto, 200)}, ${txt(b.puesto, 200)}, ${txt(b.telefono, 50)}, ${txt(b.ciudad, 100)}, ${m ? txt(b.modalidad, 50) : null}, ${m && b.modalidad === 'Presencial' ? txt(b.direccion, 300) : null},
          ${estado}, ${m ? txt(b.ejecutivo, 100) : null}, ${m ? 'agendada' : 'prospecto'}, ${txt(b.notas)}) returning id`;
      await addHist(r[0].id, u.id, b.hist);
      return { id: r[0].id };
    },
    async editar(req, u, b) {
      need(u);
      const c = await canTouch(u, b.id);
      if (!c) throw httpErr(404, 'No encontré esa cita.');
      const f = b.fields || {};
      if (f.etapa !== undefined && !ETAPAS.includes(f.etapa)) throw httpErr(400, 'Etapa no válida.');
      // Seguimiento: lo edita el cliente o Nexus
      await sql`update citas set
        etapa = coalesce(${f.etapa ?? null}, etapa),
        valor = case when ${f.valor !== undefined} then ${Number(f.valor) || 0}::numeric else valor end,
        proximo = case when ${f.proximo !== undefined} then ${txt(f.proximo, 300)} else proximo end,
        fecha_seg = case when ${f.fecha_seg !== undefined} then ${nz(f.fecha_seg) ?? null}::date else fecha_seg end,
        notas = case when ${f.notas !== undefined} then ${txt(f.notas)} else notas end,
        actualizado = now()
        where id = ${b.id}`;
      // Datos de la cita: solo Nexus
      if (u.rol === 'master' && f.estado !== undefined) {
        if (!ESTADOS.includes(f.estado)) throw httpErr(400, 'Estado no válido.');
        await sql`update citas set estado = ${f.estado}, fecha = ${nz(f.fecha) ?? null}::date, hora = ${nz(f.hora) ?? null}::time,
          modalidad = ${txt(f.modalidad, 50)}, direccion = ${f.modalidad === 'Presencial' ? txt(f.direccion, 300) : null} where id = ${b.id}`;
      }
      await addHist(b.id, u.id, b.hist);
      return { ok: true };
    },
  };

  return async function handler(req, res) {
    try {
      const a = String((req.query && req.query.a) || new URL(req.url, 'http://x').searchParams.get('a') || '');
      const fn = actions[a];
      if (!fn) return send(res, 404, { error: 'Acción desconocida' });
      if (!sql) return send(res, 503, { error: 'nodb' });
      if (a !== 'me' && a !== 'data' && a !== 'leads') {
        if (req.method !== 'POST' || !String(req.headers['content-type'] || '').includes('application/json')) return send(res, 405, { error: 'Usa POST con JSON' });
      }
      await (ready ??= init().catch((e) => { ready = null; throw e; }));
      const u = await currentUser(req);
      const out = await fn(req, u, req.body || {}, res);
      send(res, 200, out);
    } catch (e) {
      if (e.status) return send(res, e.status, { error: e.message });
      console.error(e);
      send(res, 500, { error: 'Error del servidor' });
    }
  };
}

function httpErr(status, message) { const e = new Error(message); e.status = status; return e; }
function need(u, rol) {
  if (!u) throw httpErr(401, 'Tu sesión terminó. Vuelve a entrar.');
  if (rol && u.rol !== rol) throw httpErr(403, 'No tienes permiso para esto.');
}
function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}
