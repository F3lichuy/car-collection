-- ════════════════════════════════════════════════════════════════════════
-- Rendimiento y reglas del catálogo. Se corre UNA vez en Supabase → SQL Editor (se puede repetir sin riesgo).
--   1. cc_comunidad   cifras de Inicio y colección de la semana calculadas en la base (KB en vez de MB)
--   2. Reglas         qué puede entrar al catálogo público (las mismas de js/reglas.js)
--   3. fichas_autos   base de specs, colores y configuraciones que crece sola
--   4. ia_uso         tope diario de fotos identificadas con IA (control de gasto)
-- No borra ni cambia coches que ya existen.
-- ════════════════════════════════════════════════════════════════════════

-- ¿Quien está usando la página administra? (profiles.is_admin)
create or replace function public.cc_es_admin() returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select p.is_admin from public.profiles p where p.user_id = auth.uid()), false)
$$;
revoke all on function public.cc_es_admin() from public;
grant execute on function public.cc_es_admin() to anon, authenticated;

-- ---------- 1. Cifras de la comunidad ----------
create or replace function public.cc_tiene_foto(c jsonb) returns boolean language sql immutable as $$
  select coalesce(c->>'image','') <> '' or exists (
    select 1 from jsonb_array_elements(case when jsonb_typeof(c->'specs')='array' then c->'specs' else '[]'::jsonb end) s
    where jsonb_typeof(s->'images')='array' and jsonb_array_length(s->'images')>0)
$$;

create or replace function public.cc_comunidad(semana int) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r jsonb; n_ok int; f record;
begin
  with g as (
    select p.username, ga.data, ga.data->'cars' as cars
    from public.garages ga join public.profiles p on p.user_id = ga.user_id and p.is_public
    where jsonb_typeof(ga.data->'cars')='array' and jsonb_array_length(ga.data->'cars')>0
  ), v as (
    select sum(case when c->>'price' ~ '^\d{1,12}(\.\d+)?$' then (c->>'price')::numeric else 0 end) as valor, count(*) as coches
    from g, jsonb_array_elements(g.cars) c
  )
  select jsonb_build_object('n',(select count(*) from g),'coches',coalesce(v.coches,0),'valor',coalesce(v.valor,0),'historias',(select count(*) from public.stories)) into r from v;

  select count(*) into n_ok from public.garages ga join public.profiles p on p.user_id=ga.user_id and p.is_public
    where jsonb_typeof(ga.data->'cars')='array' and (select count(*) from jsonb_array_elements(ga.data->'cars') c where public.cc_tiene_foto(c))>=8;
  if n_ok > 0 then
    select p.username, ga.data into f from public.garages ga join public.profiles p on p.user_id=ga.user_id and p.is_public
      where jsonb_typeof(ga.data->'cars')='array' and (select count(*) from jsonb_array_elements(ga.data->'cars') c where public.cc_tiene_foto(c))>=8
      order by p.username offset (abs(semana) % n_ok) limit 1;
    -- sin notas personales: solo lo que se dibuja
    r := r || jsonb_build_object('destacada', jsonb_build_object('username',f.username,'profile',f.data->'profile','cars',(
      select regexp_replace(jsonb_agg(c - 'notes')::text, '"data:image[^"]*"', '""', 'g')::jsonb   -- sin fotos incrustadas (pesan MB)
      from jsonb_array_elements(f.data->'cars') c where public.cc_tiene_foto(c))));
  end if;
  return r;
end $$;
revoke all on function public.cc_comunidad(int) from public;
grant execute on function public.cc_comunidad(int) to anon, authenticated;

-- Historias viejas traen la foto dentro de la base (medio MB cada una). Este permiso deja que la página las pase al almacenamiento.
drop policy if exists stories_update on public.stories;
create policy stories_update on public.stories for update to authenticated
  using (user_id = auth.uid() or public.cc_es_admin()) with check (user_id = auth.uid() or public.cc_es_admin());
revoke update on public.stories from anon, authenticated;
grant update (title, body, images) on public.stories to authenticated;   -- autor y fecha no se pueden cambiar

-- ---------- 2. Reglas del catálogo ----------
create or replace function public.cc_norm(t text) returns text language sql immutable as $$
  select trim(regexp_replace(translate(lower(coalesce(t,'')),'áàäâãéèëêíìïîóòöôõúùüûñç','aaaaaeeeeiiiiooooouuuunc'),'[^a-z0-9]+',' ','g'))
$$;
create table if not exists public.marcas (nombre text primary key, clave text generated always as (public.cc_norm(nombre)) stored unique);
alter table public.marcas enable row level security;
drop policy if exists marcas_select on public.marcas;
create policy marcas_select on public.marcas for select using (true);
drop policy if exists marcas_admin on public.marcas;
create policy marcas_admin on public.marcas for all to authenticated using (public.cc_es_admin()) with check (public.cc_es_admin());
insert into public.marcas(nombre) values ('Abarth'),('AC'),('Acura'),('Alfa Romeo'),('Alfaholics'),('Allard'),('Alpina'),('Alpine'),('Amphicar'),('Apollo'),('Ariel'),('Aston Martin'),('Auburn'),('Audi'),('Austin'),('Austin-Healey'),('Autobianchi'),('Autozam'),('BAC'),('Bentley'),('Bitter'),('Bizzarrini'),('BMW'),('Borgward'),('Brabham'),('Brabus'),('Bristol'),('Bugatti'),('Buick'),('BYD'),('Cadillac'),('Caterham'),('Chevrolet'),('Chrysler'),('Cisitalia'),('Citroën'),('Cizeta'),('Cord'),('Cupra'),('Czinger'),('Daewoo'),('Daihatsu'),('Datsun'),('De Tomaso'),('Delage'),('Delahaye'),('Delorean'),('Denza'),('Dino'),('Dodge'),('Donkervoort'),('DS'),('Duesenberg'),('Eagle'),('Edsel'),('Facel Vega'),('Ferrari'),('Fiat'),('Fisker'),('Ford'),('Genesis'),('Ginetta'),('Glickenhaus'),('GMC'),('Gordon Murray'),('Gumpert'),('Hennessey'),('Hillman'),('Hispano-Suiza'),('Holden'),('Honda'),('Horch'),('HSV'),('Hudson'),('Hummer'),('Hyundai'),('Infiniti'),('International'),('Isdera'),('Iso'),('Isuzu'),('Jaguar'),('Jeep'),('Jensen'),('Kia'),('Koenigsegg'),('KTM'),('Lada'),('Lagonda'),('Lamborghini'),('Lancia'),('Land Rover'),('Lexus'),('Lincoln'),('Lister'),('Lotus'),('Lucid'),('Lynk & Co'),('Marcos'),('Maserati'),('Mastretta'),('Matra'),('Maybach'),('Mazda'),('McLaren'),('Mercedes-Benz'),('Mercury'),('MG'),('Microcar'),('Mini'),('Mitsubishi'),('Mitsuoka'),('Morgan'),('Morris'),('Nio'),('Nissan'),('Noble'),('NSU'),('Oldsmobile'),('Opel'),('Packard'),('Pagani'),('Panhard'),('Panoz'),('Peugeot'),('Pininfarina'),('Plymouth'),('Polestar'),('Pontiac'),('Porsche'),('Puch'),('Radical'),('RAM'),('Range Rover'),('Renault'),('Rezvani'),('Rimac'),('Rivian'),('Rolls-Royce'),('Rover'),('RUF'),('Saab'),('Saleen'),('Saturn'),('Scion'),('SEAT'),('Shelby'),('Simca'),('Singer'),('Skoda'),('Smart'),('Spyker'),('SSC'),('Studebaker'),('Stutz'),('Subaru'),('Sunbeam'),('Suzuki'),('Talbot'),('Tatra'),('Tesla'),('Toyota'),('Triumph'),('Tucker'),('TVR'),('Ultima'),('VAM'),('Vauxhall'),('Vector'),('Venturi'),('Volkswagen'),('Volvo'),('W Motors'),('Westfield'),('Wiesmann'),('Willys'),('Xiaomi'),('Zagato'),('Zeekr'),('Zenvo') on conflict do nothing;

create or replace function public.cc_revisar_catalogo() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare txt text := public.cc_norm(coalesce(new.brand,'')||' '||coalesce(new.name,'')); crudo text := coalesce(new.brand,'')||' '||coalesce(new.name,''); hoy int;
begin
  -- quien administra puede publicar lo que sea; si la marca es nueva, queda dada de alta
  if public.cc_es_admin() then
    if coalesce(trim(new.brand),'') <> '' then insert into public.marcas(nombre) values (trim(new.brand)) on conflict do nothing; end if;
    return new;
  end if;
  -- lo que ya estaba publicado se puede seguir completando con fotos y versiones
  if tg_op = 'UPDATE' and (new.brand, new.name, new.year) is not distinct from (old.brand, old.name, old.year) then
    if coalesce(new.image,'') like 'data:%' then raise exception 'catalogo: la foto debe estar en el almacenamiento'; end if;
    return new;
  end if;
  if txt ~ '\y(moto(s|cicleta|cicletas|neta)?|motorcycle|scooter|cuatrimoto|atv|razr|can ?am|maverick x3|cbr ?\d*|gsx ?r?\d*|hayabusa|goldwing|gold wing|r ?1[12]50 ?gs|s ?1000 ?rr|reloj(es)?|casa|departamento|depa|terreno|rancho|yate|lancha|remolque|tractor|rines?|llantas?|parrilla|facia|motor completo|transmision completa|refacci(on|ones)|autopartes|en partes|por partes|playera|gorra|hot ?wheels|escala 1 ?\d\d)\y' then raise exception 'catalogo: no parece un coche'; end if;
  if txt ~ '\y(puta|puto|pendej\w*|verga|cabron\w*|chinga\w*|culer\w*|mierda|fuck\w*|shit|bitch|nigg\w*|porn\w*|xxx|nude)\y' then raise exception 'catalogo: nombre no permitido'; end if;
  if crudo ~* '\y(vendo|se vende|en venta|whats(app)?|wats|llamar|informes|inbox|contado|enganche|mensualidades|financiamiento|cambio por|negociable|remato|urge)\y|https?:|www\.|\.com\y|(?:\d[\s.-]?){10,}|\$\s?\d' then raise exception 'catalogo: el nombre parece un anuncio'; end if;
  if not exists (select 1 from public.marcas where clave = public.cc_norm(new.brand)) then raise exception 'catalogo: marca desconocida'; end if;
  if public.cc_norm(new.name) = '' or length(new.name) > 80 or public.cc_norm(new.name) = public.cc_norm(new.brand) then raise exception 'catalogo: modelo invalido'; end if;
  if coalesce(new.year::text,'') !~ '^\d{4}$' or new.year::text::int not between 1885 and extract(year from now())::int + 2 then raise exception 'catalogo: anio invalido'; end if;
  if coalesce(new.image,'') !~ '^https?:' then raise exception 'catalogo: falta foto'; end if;
  if tg_op = 'INSERT' then
    select count(*) into hoy from public.catalog where added_by = new.added_by and created_at > now() - interval '1 day';
    if hoy >= 300 then raise exception 'catalogo: demasiados coches en un dia'; end if;
  end if;
  return new;
end $$;
drop trigger if exists catalogo_reglas on public.catalog;
create trigger catalogo_reglas before insert or update on public.catalog for each row execute function public.cc_revisar_catalogo();

-- ---------- 3. Base de specs, colores y configuraciones ----------
create table if not exists public.fichas_autos (
  clave text primary key, marca text not null, modelo text not null, generacion text, desde int, hasta int,
  ficha jsonb not null default '{}'::jsonb, colores jsonb not null default '[]'::jsonb, detalles jsonb not null default '[]'::jsonb,
  veces int not null default 1, actualizado timestamptz not null default now());
alter table public.fichas_autos enable row level security;
drop policy if exists fichas_select on public.fichas_autos;
create policy fichas_select on public.fichas_autos for select using (true);
drop policy if exists fichas_admin on public.fichas_autos;
create policy fichas_admin on public.fichas_autos for all to authenticated using (public.cc_es_admin()) with check (public.cc_es_admin());

create or replace function public.ficha_guardar(p_clave text, p_marca text, p_modelo text, p_generacion text, p_desde int, p_hasta int, p_ficha jsonb, p_color text, p_detalles jsonb)
returns void language sql security definer set search_path = public, pg_temp as $$
  insert into public.fichas_autos as f (clave,marca,modelo,generacion,desde,hasta,ficha,colores,detalles)
  values (p_clave,p_marca,p_modelo,p_generacion,p_desde,p_hasta,coalesce(p_ficha,'{}'::jsonb),case when p_color is null then '[]'::jsonb else jsonb_build_array(p_color) end,coalesce(p_detalles,'[]'::jsonb))
  on conflict (clave) do update set veces = f.veces+1, actualizado = now(),
    colores = (select coalesce(jsonb_agg(x),'[]'::jsonb) from (select distinct x from jsonb_array_elements(f.colores||excluded.colores) x limit 60) q),
    detalles = (select coalesce(jsonb_agg(x),'[]'::jsonb) from (select distinct x from jsonb_array_elements(f.detalles||excluded.detalles) x limit 60) q),
    ficha = f.ficha || jsonb_strip_nulls(excluded.ficha - array(select k from jsonb_object_keys(jsonb_strip_nulls(f.ficha)) k));   -- solo llena huecos: no pisa lo que ya estaba
$$;
revoke all on function public.ficha_guardar(text,text,text,text,int,int,jsonb,text,jsonb) from public, anon, authenticated;
grant execute on function public.ficha_guardar(text,text,text,text,int,int,jsonb,text,jsonb) to service_role;

-- ---------- 4. Tope de la IA ----------
create table if not exists public.ia_uso (usuario uuid not null, dia date not null default current_date, n int not null default 0, primary key (usuario, dia));
alter table public.ia_uso enable row level security;   -- sin políticas: solo la función del servidor la toca
create or replace function public.ia_consumir(p_usuario uuid, p_max_usuario int, p_max_total int) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare mio int; total int;
begin
  perform pg_advisory_xact_lock(hashtext('ia_uso'));
  select coalesce(sum(n),0), coalesce(sum(n) filter (where usuario = p_usuario),0) into total, mio from public.ia_uso where dia = current_date;
  if mio >= p_max_usuario or total >= p_max_total then return false; end if;
  insert into public.ia_uso(usuario,n) values (p_usuario,1) on conflict (usuario,dia) do update set n = public.ia_uso.n + 1;
  return true;
end $$;
revoke all on function public.ia_consumir(uuid,int,int) from public, anon, authenticated;
grant execute on function public.ia_consumir(uuid,int,int) to service_role;
