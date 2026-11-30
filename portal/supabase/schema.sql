-- Nexus · Portal de citas. Esquema para Supabase (Postgres + Auth).
-- Cada usuario entra con su correo. La tabla perfiles dice si es del equipo Nexus (master)
-- o de qué cliente es. Las políticas RLS hacen que un cliente solo pueda leer y editar lo suyo.

create table clientes (
  id uuid primary key default gen_random_uuid(),
  empresa text not null,
  contacto text, puesto text, email text, whatsapp text, ciudad text,
  modalidad text check (modalidad in ('Online','Presencial','Según prospecto')),
  inicio date default current_date,
  estado text default 'Activo' check (estado in ('Activo','En pausa','Baja')),
  citas_garantizadas int default 5,
  creado timestamptz default now()
);

create table perfiles (
  id uuid primary key references auth.users on delete cascade,
  nombre text,
  rol text not null check (rol in ('master','cliente')),
  cliente_id uuid references clientes on delete cascade,
  check ((rol = 'cliente') = (cliente_id is not null))
);

create table citas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes on delete cascade,
  origen text not null default 'nexus' check (origen in ('nexus','cliente')),
  -- Datos de la cita: los captura Nexus
  fecha date, hora time,
  prospecto text not null, contacto text, puesto text, telefono text, ciudad text,
  modalidad text check (modalidad in ('Online','Presencial')),
  estado text check (estado in ('Agendada','Confirmada','Realizada','No efectiva','Reagendada','Cancelada')),
  ejecutivo text,
  -- Seguimiento: lo edita el cliente
  etapa text not null default 'agendada'
    check (etapa in ('prospecto','agendada','realizada','propuesta','negociacion','ganado','perdido')),
  valor numeric default 0, proximo text, fecha_seg date, notas text,
  creado timestamptz default now(), actualizado timestamptz default now()
);
create index on citas (cliente_id, fecha);

create table historial (
  id bigint generated always as identity primary key,
  cita_id uuid not null references citas on delete cascade,
  autor uuid references auth.users default auth.uid(),
  texto text not null,
  creado timestamptz default now()
);

-- Funciones auxiliares
create function es_master() returns boolean language sql stable security definer set search_path = public as
  $$ select exists (select 1 from perfiles where id = auth.uid() and rol = 'master') $$;
create function mi_cliente() returns uuid language sql stable security definer set search_path = public as
  $$ select cliente_id from perfiles where id = auth.uid() $$;

alter table clientes enable row level security;
alter table perfiles enable row level security;
alter table citas enable row level security;
alter table historial enable row level security;

-- Master: todo
create policy master_all on clientes for all using (es_master()) with check (es_master());
create policy master_all on perfiles for all using (es_master()) with check (es_master());
create policy master_all on citas for all using (es_master()) with check (es_master());
create policy master_all on historial for all using (es_master()) with check (es_master());

-- Cliente: solo lo suyo
create policy cliente_ve on clientes for select using (id = mi_cliente());
create policy yo on perfiles for select using (id = auth.uid());
create policy cliente_ve on citas for select using (cliente_id = mi_cliente());
create policy cliente_edita on citas for update using (cliente_id = mi_cliente()) with check (cliente_id = mi_cliente());
create policy cliente_agrega on citas for insert with check (cliente_id = mi_cliente() and origen = 'cliente');
create policy cliente_ve on historial for select using (exists (select 1 from citas c where c.id = cita_id and c.cliente_id = mi_cliente()));
create policy cliente_escribe on historial for insert with check (exists (select 1 from citas c where c.id = cita_id and c.cliente_id = mi_cliente()));

-- El cliente solo puede cambiar los campos de seguimiento de las citas que agendó Nexus
create function proteger_campos_nexus() returns trigger language plpgsql as $$
begin
  if not es_master() and old.origen = 'nexus' then
    new.fecha := old.fecha; new.hora := old.hora; new.prospecto := old.prospecto;
    new.contacto := old.contacto; new.puesto := old.puesto; new.telefono := old.telefono;
    new.ciudad := old.ciudad; new.modalidad := old.modalidad; new.estado := old.estado;
    new.ejecutivo := old.ejecutivo; new.cliente_id := old.cliente_id; new.origen := old.origen;
  end if;
  new.actualizado := now();
  return new;
end $$;
create trigger proteger before update on citas for each row execute function proteger_campos_nexus();
