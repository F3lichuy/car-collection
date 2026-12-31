-- Salas de retos: jugar en grupo con un enlace, todos al mismo tiempo.
-- Supabase → SQL Editor → New query → pega todo → Run. Se puede correr varias veces; no borra partidas ni récords.
--
-- El servidor lleva el reloj, guarda la respuesta correcta y reparte los puntos por orden de llegada.
-- Las tablas están cerradas: el navegador solo usa las funciones reto_*.
-- Crear una sala pide cuenta; para jugar basta un apodo.
begin;

create table if not exists public.retos_salas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  anfitrion uuid not null references auth.users(id) on delete cascade,
  config jsonb not null default '{}',
  estado text not null default 'espera' check (estado in ('espera','jugando','fin')),
  fase text not null default 'espera' check (fase in ('espera','cuenta','pregunta','resultado','fin')),
  n int not null default 0,
  total int not null default 0,
  segundos int not null default 15,
  partida int not null default 1,
  inicio timestamptz, hasta timestamptz,
  creada timestamptz not null default now()
);
create index if not exists retos_salas_anfitrion on public.retos_salas(anfitrion, creada desc);
create table if not exists public.retos_preguntas (
  sala uuid not null references public.retos_salas(id) on delete cascade,
  n int not null, publico jsonb not null,
  correcta int,                       -- null en las votaciones: gana lo que diga la mayoría
  voto boolean not null default false,
  primary key (sala, n)
);
create table if not exists public.retos_jugadores (
  id uuid primary key default gen_random_uuid(),
  sala uuid not null references public.retos_salas(id) on delete cascade,
  ficha uuid not null default gen_random_uuid(),   -- secreto del navegador de cada jugador
  user_id uuid references auth.users(id) on delete set null,
  nombre text not null, avatar text,
  puntos int not null default 0, racha int not null default 0, mejor int not null default 0, aciertos int not null default 0,
  ultimo int not null default 0, fuera boolean not null default false,
  visto timestamptz not null default now(), llego timestamptz not null default now()
);
create index if not exists retos_jugadores_sala on public.retos_jugadores(sala);
create unique index if not exists retos_jugadores_cuenta on public.retos_jugadores(sala, user_id) where user_id is not null;
create table if not exists public.retos_respuestas (
  sala uuid not null references public.retos_salas(id) on delete cascade,
  n int not null, jugador uuid not null references public.retos_jugadores(id) on delete cascade,
  opcion int not null, llego timestamptz not null default clock_timestamp(),
  ok boolean, puntos int not null default 0,
  primary key (sala, n, jugador)
);
create table if not exists public.retos_ranking (
  user_id uuid primary key references auth.users(id) on delete cascade,
  puntos bigint not null default 0, partidas int not null default 0, ganadas int not null default 0, mejor_racha int not null default 0,
  puntos_semana bigint not null default 0, semana date not null default (date_trunc('week', now())::date),
  avatar text, actualizado timestamptz not null default now()
);
alter table public.retos_salas enable row level security;
alter table public.retos_preguntas enable row level security;
alter table public.retos_jugadores enable row level security;
alter table public.retos_respuestas enable row level security;
alter table public.retos_ranking enable row level security;
revoke all on public.retos_salas, public.retos_preguntas, public.retos_jugadores, public.retos_respuestas, public.retos_ranking from anon, authenticated;

-- ---------- internas ----------
create or replace function public._reto_foto_ok(u text) returns boolean language sql immutable set search_path = public as $$
  select u is null or (length(u) < 700 and u ~ '^https://((upload|thumb)\.wikimedia\.org|cdn\.freesound\.org|[a-z0-9]+\.supabase\.co/storage/v1/(object|render/image)/public)/') $$;

-- revisa y guarda las preguntas de una partida
create or replace function public._reto_carga(s uuid, c jsonb, q jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare i int := 0; x jsonb; o jsonb; v boolean; k int; nop int; seg int;
begin
  if jsonb_typeof(q) is distinct from 'array' or jsonb_array_length(q) not between 3 and 30 then raise exception 'Número de rondas no válido'; end if;
  seg := coalesce((c->>'segundos')::int, 15);
  if seg not between 5 and 60 then raise exception 'Tiempo no válido'; end if;
  delete from retos_preguntas where sala = s;
  for x in select value from jsonb_array_elements(q) loop
    i := i + 1;
    if length(x::text) > 6000 or coalesce(x->>'tipo','') not in ('foto','sonido','anio','duelo','torneo','tier') then raise exception 'Pregunta no válida'; end if;
    v := (x->>'tipo') in ('torneo','tier');
    if x ? 'de' then
      -- torneo: los dos coches salen de los ganadores de rondas anteriores
      if jsonb_array_length(x->'de') <> 2 or (x->'de'->>0)::int not between 1 and i-1 or (x->'de'->>1)::int not between 1 and i-1 then raise exception 'Llave no válida'; end if;
    else
      nop := jsonb_array_length(x->'opciones');
      if nop is null or nop not between 2 and 6 then raise exception 'Opciones no válidas'; end if;
      for o in select value from jsonb_array_elements(x->'opciones') loop
        if length(coalesce(o->>'t','')) not between 1 and 90 or not _reto_foto_ok(o->>'img') then raise exception 'Opción no válida'; end if;
      end loop;
    end if;
    if not _reto_foto_ok(x->>'img') or not _reto_foto_ok(x->>'audio') or not _reto_foto_ok(x->'res'->>'img') then raise exception 'Archivo no válido'; end if;
    k := case when v then null else (x->>'correcta')::int end;
    if not v and (k is null or k not between 0 and nop-1) then raise exception 'Respuesta no válida'; end if;
    insert into retos_preguntas(sala, n, publico, correcta, voto) values (s, i, x - 'correcta', k, v);
  end loop;
  update retos_salas set config = c, total = i, segundos = seg where id = s;
end $$;

-- cierra la ronda: aciertos, puntos por orden de llegada y rachas
create or replace function public._reto_cierra(s retos_salas) returns void
language plpgsql security definer set search_path = public as $$
declare p retos_preguntas; gana int; maxv int;
begin
  select * into p from retos_preguntas where sala = s.id and n = s.n;
  if p.voto then
    -- gana la mayoría; si hay empate, puntúan todas las opciones empatadas y avanza la que llegó antes
    select max(c) into maxv from (select count(*) c from retos_respuestas where sala = s.id and n = s.n group by opcion) z;
    update retos_respuestas r set ok = (select count(*) from retos_respuestas x where x.sala = s.id and x.n = s.n and x.opcion = r.opcion) = maxv where r.sala = s.id and r.n = s.n;
    update retos_respuestas set puntos = case when ok then 50 else 0 end where sala = s.id and n = s.n;
    select opcion into gana from retos_respuestas where sala = s.id and n = s.n and ok group by opcion order by avg(extract(epoch from llego)) limit 1;
    update retos_preguntas set correcta = coalesce(gana, 0) where sala = s.id and n = s.n;
  else
    update retos_respuestas set ok = (opcion = p.correcta) where sala = s.id and n = s.n;
    -- 1.º 100, 2.º 90, 3.º 80… nunca menos de 30
    update retos_respuestas r set puntos = greatest(30, 110 - 10 * z.pos)
      from (select jugador, row_number() over (order by llego, jugador)::int pos from retos_respuestas where sala = s.id and n = s.n and ok) z
      where r.sala = s.id and r.n = s.n and r.jugador = z.jugador;
    -- racha: +10 por cada acierto seguido, hasta +50
    update retos_respuestas r set puntos = r.puntos + 10 * least(5, j.racha) from retos_jugadores j
      where r.sala = s.id and r.n = s.n and r.ok and j.id = r.jugador;
  end if;
  update retos_jugadores j set
      puntos = j.puntos + coalesce(r.puntos, 0), ultimo = coalesce(r.puntos, 0),
      racha = case when coalesce(r.ok, false) then j.racha + 1 else 0 end,
      mejor = greatest(j.mejor, case when coalesce(r.ok, false) then j.racha + 1 else 0 end),
      aciertos = j.aciertos + case when coalesce(r.ok, false) then 1 else 0 end
    from (select id from retos_jugadores where sala = s.id) t left join retos_respuestas r on r.sala = s.id and r.n = s.n and r.jugador = t.id
    where j.id = t.id;
end $$;

-- al terminar: el ranking solo cuenta partidas con al menos dos personas que jugaron de verdad
create or replace function public._reto_final(s retos_salas) returns void
language plpgsql security definer set search_path = public as $$
declare wk date := date_trunc('week', now())::date; tope int; jugaron int;
begin
  select count(distinct jugador) into jugaron from retos_respuestas where sala = s.id;
  if jugaron < 2 then return; end if;
  select max(puntos) into tope from retos_jugadores where sala = s.id and not fuera;
  insert into retos_ranking as k (user_id, puntos, partidas, ganadas, mejor_racha, puntos_semana, semana, avatar)
    select j.user_id, j.puntos, 1, case when j.puntos = tope and tope > 0 then 1 else 0 end, j.mejor, j.puntos, wk, j.avatar
      from retos_jugadores j where j.sala = s.id and j.user_id is not null and not j.fuera and exists (select 1 from retos_respuestas r where r.jugador = j.id)
  on conflict (user_id) do update set
    puntos = k.puntos + excluded.puntos, partidas = k.partidas + 1, ganadas = k.ganadas + excluded.ganadas,
    mejor_racha = greatest(k.mejor_racha, excluded.mejor_racha),
    puntos_semana = case when k.semana = wk then k.puntos_semana else 0 end + excluded.puntos_semana, semana = wk,
    avatar = coalesce(excluded.avatar, k.avatar), actualizado = now();
end $$;

-- mueve la sala según el reloj; la puede disparar cualquier jugador, pero solo avanza una vez
create or replace function public._reto_avanza(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s retos_salas; t timestamptz; p jsonb; a jsonb; b jsonb; todos boolean;
begin
  select * into s from retos_salas where id = sid;
  if s.estado <> 'jugando' then return; end if;
  for vuelta in 1..4 loop
    t := clock_timestamp();
    todos := s.fase = 'pregunta' and t >= s.inicio and exists (select 1 from retos_respuestas where sala = sid and n = s.n) and not exists (
      select 1 from retos_jugadores j where j.sala = sid and not j.fuera and j.visto > t - interval '12 seconds'
        and not exists (select 1 from retos_respuestas r where r.sala = sid and r.n = s.n and r.jugador = j.id));
    if t < s.hasta and not todos then return; end if;
    select * into s from retos_salas where id = sid for update;      -- a partir de aquí, de uno en uno
    if s.estado <> 'jugando' or (clock_timestamp() < s.hasta and not (todos and s.fase = 'pregunta')) then return; end if;
    if s.fase = 'cuenta' then
      -- 600 ms de margen: la pregunta llega a todos y aparece en el mismo instante
      s.fase := 'pregunta'; s.inicio := greatest(s.hasta, t) + interval '600 milliseconds'; s.hasta := s.inicio + make_interval(secs => s.segundos);
    elsif s.fase = 'pregunta' then
      perform _reto_cierra(s);
      s.fase := 'resultado'; s.inicio := t; s.hasta := t + interval '5 seconds';
    elsif s.n >= s.total then
      perform _reto_final(s);
      s.fase := 'fin'; s.estado := 'fin'; s.inicio := t; s.hasta := null;
    else
      s.n := s.n + 1; s.fase := 'cuenta'; s.inicio := t; s.hasta := t + interval '3 seconds';
      select publico into p from retos_preguntas where sala = sid and n = s.n;
      if p ? 'de' then
        select publico->'opciones'->correcta into a from retos_preguntas where sala = sid and n = (p->'de'->>0)::int;
        select publico->'opciones'->correcta into b from retos_preguntas where sala = sid and n = (p->'de'->>1)::int;
        update retos_preguntas set publico = (p - 'de') || jsonb_build_object('opciones', jsonb_build_array(a, b)) where sala = sid and n = s.n;
      end if;
    end if;
    update retos_salas set fase = s.fase, estado = s.estado, n = s.n, inicio = s.inicio, hasta = s.hasta where id = sid;
    if s.estado = 'fin' then return; end if;
  end loop;
end $$;

create or replace function public._reto_mi(cod text, f uuid) returns retos_jugadores
language plpgsql stable security definer set search_path = public as $$
declare j retos_jugadores;
begin
  select x.* into j from retos_jugadores x join retos_salas s on s.id = x.sala where s.codigo = upper(cod) and x.ficha = f;
  if j.id is null then raise exception 'No estás en esta sala'; end if;
  if j.fuera then raise exception 'El anfitrión te sacó de la sala'; end if;
  return j;
end $$;

-- ---------- lo que usa la página ----------
create or replace function public.reto_crear(config jsonb, preguntas jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); c text; s uuid; abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if u is null then raise exception 'Crea tu cuenta para invitar'; end if;
  if (select count(*) from retos_salas where anfitrion = u and creada > now() - interval '1 day') >= 40 then raise exception 'Llegaste al límite de salas por hoy'; end if;
  delete from retos_salas where creada < now() - interval '3 days';
  loop
    select string_agg(substr(abc, 1 + floor(random() * length(abc))::int, 1), '') into c from generate_series(1, 5);
    exit when not exists (select 1 from retos_salas where codigo = c);
  end loop;
  insert into retos_salas(codigo, anfitrion) values (c, u) returning id into s;
  perform _reto_carga(s, config, preguntas);
  return c;
end $$;

-- otra partida en la misma sala, con el mismo enlace
create or replace function public.reto_otra(cod text, config jsonb, preguntas jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare s retos_salas;
begin
  select * into s from retos_salas where codigo = upper(cod) for update;
  if s.id is null or s.anfitrion is distinct from auth.uid() then raise exception 'Solo el anfitrión puede hacer eso'; end if;
  if s.estado = 'jugando' then raise exception 'La partida sigue en curso'; end if;
  delete from retos_respuestas where sala = s.id;
  perform _reto_carga(s.id, config, preguntas);
  update retos_jugadores set puntos = 0, racha = 0, mejor = 0, aciertos = 0, ultimo = 0 where sala = s.id;
  delete from retos_jugadores where sala = s.id and visto < now() - interval '10 minutes';
  update retos_salas set estado = 'espera', fase = 'espera', n = 0, inicio = null, hasta = null, partida = partida + 1 where id = s.id;
end $$;

-- lo que ve quien abre el enlace antes de poner su apodo
create or replace function public.reto_ver(cod text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('codigo', s.codigo, 'estado', s.estado, 'total', s.total, 'segundos', s.segundos, 'config', s.config,
    'anfitrion', (select username from profiles where user_id = s.anfitrion), 'soy_anfitrion', s.anfitrion is not distinct from auth.uid(),
    'jugadores', (select count(*) from retos_jugadores where sala = s.id and not fuera))
  from retos_salas s where s.codigo = upper(cod) $$;

create or replace function public.reto_entrar(cod text, nombre text, foto text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s retos_salas; j retos_jugadores; u uuid := auth.uid(); nom text; base text; i int := 1;
begin
  select * into s from retos_salas where codigo = upper(cod) for update;
  if s.id is null then raise exception 'Esa sala no existe o ya caducó'; end if;
  if u is not null then
    select * into j from retos_jugadores where sala = s.id and user_id = u;
    if j.fuera then raise exception 'El anfitrión te sacó de la sala'; end if;
    if j.id is not null then update retos_jugadores set visto = now() where id = j.id; return jsonb_build_object('ficha', j.ficha, 'id', j.id); end if;
    select p.username into nom from profiles p where p.user_id = u;   -- con cuenta, tu nombre es el de tu perfil
  end if;
  nom := left(regexp_replace(btrim(regexp_replace(coalesce(nom, reto_entrar.nombre, ''), '[[:cntrl:]<>]', '', 'g')), '\s+', ' ', 'g'), 18);
  if length(nom) < 2 then raise exception 'Escribe un apodo de al menos 2 letras'; end if;
  if (select count(*) from retos_jugadores x where x.sala = s.id and not x.fuera) >= 30 then raise exception 'La sala está llena'; end if;
  base := nom;
  while exists (select 1 from retos_jugadores x where x.sala = s.id and lower(x.nombre) = lower(nom)) loop i := i + 1; nom := left(base, 15) || ' ' || i; end loop;
  insert into retos_jugadores(sala, user_id, nombre, avatar) values (s.id, u, nom, case when u is not null and foto ~ '^https://' and length(foto) < 600 then foto end) returning * into j;
  return jsonb_build_object('ficha', j.ficha, 'id', j.id);
end $$;

create or replace function public.reto_estado(cod text, ficha uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare j retos_jugadores := _reto_mi(cod, ficha); s retos_salas; p retos_preguntas; q jsonb; luego jsonb;
begin
  if j.visto < now() - interval '4 seconds' then update retos_jugadores set visto = now() where id = j.id; end if;
  perform _reto_avanza(j.sala);
  select * into s from retos_salas where id = j.sala;
  if s.fase in ('cuenta','pregunta','resultado') then
    select * into p from retos_preguntas where sala = s.id and n = s.n;
    -- en la cuenta regresiva solo viaja el archivo, para que a todos les cargue antes de empezar
    q := case s.fase when 'cuenta' then jsonb_build_object('tipo', p.publico->'tipo', 'img', p.publico->'img', 'audio', p.publico->'audio', 'inicio', p.publico->'inicio', 'vol', p.publico->'vol', 'foco', p.publico->'foco',
                       'precarga', case when p.publico->>'tipo' in ('duelo','torneo') then (select jsonb_agg(o->'img') from jsonb_array_elements(p.publico->'opciones') o) end)
      when 'pregunta' then p.publico - 'res'
      else p.publico || jsonb_build_object('correcta', p.correcta, 'votos', (select jsonb_object_agg(opcion, c) from (select opcion, count(*) c from retos_respuestas where sala = s.id and n = s.n group by opcion) z)) end;
  end if;
  -- la foto o el sonido de la ronda que sigue, sin opciones ni respuesta: se descarga una ronda antes para que el internet lento no estorbe
  if s.fase in ('espera','cuenta','pregunta','resultado') then
    select jsonb_build_object('audio', x.publico->'audio', 'fotos', (select coalesce(jsonb_agg(u), '[]') from (
        select x.publico->>'img' u union all select o->>'img' from jsonb_array_elements(case when jsonb_typeof(x.publico->'opciones') = 'array' then x.publico->'opciones' else '[]' end) o) z where u is not null))
      into luego from retos_preguntas x where x.sala = s.id and x.n = case when s.fase = 'espera' then 1 else s.n + 1 end;
  end if;
  return jsonb_build_object('luego', luego, 'ahora', clock_timestamp(), 'codigo', s.codigo, 'estado', s.estado, 'fase', s.fase, 'n', s.n, 'total', s.total, 'segundos', s.segundos, 'partida', s.partida,
    'inicio', s.inicio, 'hasta', s.hasta, 'config', s.config, 'yo', j.id, 'anfitrion', j.user_id is not null and j.user_id = s.anfitrion, 'pregunta', q,
    'mia', (select opcion from retos_respuestas where sala = s.id and n = s.n and jugador = j.id),
    'jugadores', (select jsonb_agg(jsonb_build_object('id', x.id, 'nombre', x.nombre, 'avatar', x.avatar, 'cuenta', x.user_id is not null, 'jefe', x.user_id is not null and x.user_id = s.anfitrion,
        'puntos', x.puntos, 'racha', x.racha, 'mejor', x.mejor, 'aciertos', x.aciertos, 'ultimo', case when s.fase in ('resultado','fin') then x.ultimo else 0 end,
        'activo', x.visto > now() - interval '15 seconds', 'listo', r.jugador is not null, 'ok', case when s.fase = 'resultado' then coalesce(r.ok, false) end) order by x.puntos desc, x.mejor desc, x.llego)
      from retos_jugadores x left join retos_respuestas r on r.sala = s.id and r.n = s.n and r.jugador = x.id where x.sala = s.id and not x.fuera));
end $$;

create or replace function public.reto_empezar(cod text) returns void
language plpgsql security definer set search_path = public as $$
declare s retos_salas;
begin
  select * into s from retos_salas where codigo = upper(cod) for update;
  if s.id is null or s.anfitrion is distinct from auth.uid() then raise exception 'Solo el anfitrión puede empezar'; end if;
  if s.estado <> 'espera' then return; end if;
  update retos_salas set estado = 'jugando', fase = 'cuenta', n = 1, inicio = clock_timestamp(), hasta = clock_timestamp() + interval '4 seconds' where id = s.id;
end $$;

create or replace function public.reto_responder(cod text, ficha uuid, ronda int, opcion int) returns boolean
language plpgsql security definer set search_path = public as $$
declare j retos_jugadores := _reto_mi(cod, ficha); s retos_salas; nop int; t timestamptz;
begin
  select * into s from retos_salas where id = j.sala for update;      -- el orden de llegada lo pone el servidor
  t := clock_timestamp();
  if s.fase <> 'pregunta' or s.n <> ronda or t < s.inicio or t > s.hasta + interval '300 milliseconds' then return false; end if;
  select jsonb_array_length(publico->'opciones') into nop from retos_preguntas where sala = s.id and n = s.n;
  if opcion is null or opcion not between 0 and nop - 1 then return false; end if;
  insert into retos_respuestas(sala, n, jugador, opcion, llego) values (s.id, s.n, j.id, reto_responder.opcion, t) on conflict do nothing;
  update retos_jugadores set visto = t where id = j.id;
  return true;
end $$;

create or replace function public.reto_sacar(cod text, jugador uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update retos_jugadores j set fuera = true from retos_salas s
    where s.id = j.sala and s.codigo = upper(cod) and s.anfitrion = auth.uid() and j.id = reto_sacar.jugador and j.user_id is distinct from s.anfitrion;
end $$;

create or replace function public.reto_ranking(alcance text default 'semana') returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(z)), '[]') from (
    select p.username, k.avatar, k.partidas, k.ganadas, k.mejor_racha, k.user_id = auth.uid() as yo,
      case when alcance = 'semana' then k.puntos_semana else k.puntos end as puntos
    from retos_ranking k join profiles p on p.user_id = k.user_id
    where (p.is_public or k.user_id = auth.uid()) and p.username is not null and (alcance <> 'semana' or k.semana = date_trunc('week', now())::date)
    order by 7 desc, k.mejor_racha desc limit 20) z $$;

revoke execute on function public._reto_foto_ok(text), public._reto_carga(uuid,jsonb,jsonb), public._reto_cierra(retos_salas), public._reto_final(retos_salas), public._reto_avanza(uuid), public._reto_mi(text,uuid) from public, anon, authenticated;
revoke execute on function public.reto_crear(jsonb,jsonb), public.reto_otra(text,jsonb,jsonb), public.reto_empezar(text), public.reto_sacar(text,uuid) from public, anon;
grant execute on function public.reto_crear(jsonb,jsonb), public.reto_otra(text,jsonb,jsonb), public.reto_empezar(text), public.reto_sacar(text,uuid) to authenticated;
grant execute on function public.reto_ver(text), public.reto_entrar(text,text,text), public.reto_estado(text,uuid), public.reto_responder(text,uuid,int,int), public.reto_ranking(text) to anon, authenticated;
commit;
