// La página: reglas del catálogo (js/reglas.js y su copia en SQL), lectura de texto, fichas y la mezcla
// del garage cuando se edita antes de que llegue la nube.
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { freshDb, as, ADMIN, USER } from './helpers/db.mjs';

const lee = f => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const app = lee('js/app.js');
const trozo = (a, b) => { const i = app.indexOf(a); assert.ok(i >= 0, a); return app.slice(i, app.indexOf(b, i) + b.length); };
const ctx = vm.createContext({ URL, console });
vm.runInContext([lee('js/reglas.js'), lee('js/autos.js'), trozo('const MODELS={', '\n};'),
  'const normalizeCar=c=>c, normalizeIrl=c=>c;', trozo('function mergeGarage(', '\n}'),
  'globalThis.P={MODELS,FICHAS,COLORES,leerTexto,buscarFicha,revisarCatalogo,marcaOficial,mergeGarage,MARCAS_CATALOGO};'].join('\n'), ctx);
const P = ctx.P, plain = x => JSON.parse(JSON.stringify(x));

const FOTO = 'https://x.supabase.co/storage/v1/object/public/images/a.jpg';
const SI = [['Ferrari', '458 Speciale', '2014'], ['Citroen', 'DS 21', '1967'], ['Ferrari', '365 GTB/4 Daytona', '1970'], ['Lotus', 'Seven', '1960'], ['Mazda', '787B', '1991'], ['Ford', 'F-150 Harley-Davidson', '2003'], ['BMW', '2002 Turbo', '1974'], ['Porsche', '911 Carrera RS 2.7', '1973']];
const NO = [['BMW', 'S1000RR', '2020'], ['Honda', 'CBR 1000', '2019'], ['Rolex', 'Daytona', '1999'], ['Porsche', '911 vendo 55 1234 5678', '2010'], ['Marca Rara', 'X1', '2020'], ['Ferrari', 'F40', ''], ['Ford', 'Mustang GT', '2050'], ['Ferrari', 'Ferrari', '1990'], ['Ferrari', 'F40 $1,000', '1990'], ['Audi', 'Rines RS6', '2020'], ['', 'F40', '1990']];

describe('reglas del catálogo', () => {
  const rev = (b, n, y, image = FOTO) => P.revisarCatalogo({ brand: b, name: n, year: y, image });
  test('en la página', () => {
    for (const c of SI) assert.deepEqual(plain(rev(...c).faltan), [], c.join(' '));
    for (const c of NO) assert.equal(rev(...c).ok, false, c.join(' '));
    assert.equal(rev('Ferrari', 'F40', '1990', 'data:image/jpeg;base64,xx').ok, false, 'sin foto en la nube');
    assert.equal(P.revisarCatalogo({ brand: 'Marca Rara', name: 'X1', year: '2020', image: FOTO }, ['Marca Rara']).ok, true, 'marca dada de alta');
  });
  test('todas las marcas del autocompletado entran', () => {
    for (const b of Object.keys(P.MODELS)) assert.ok(P.marcaOficial(b), b);
    for (const f of P.FICHAS) assert.ok(P.marcaOficial(f.marca) && f.desde <= f.hasta && f.motor, f.modelo);
    for (const b of Object.keys(P.COLORES)) assert.ok(P.marcaOficial(b), b);
  });
});

describe('reglas y rendimiento en la base (rendimiento-y-reglas.sql)', () => {
  let db;
  before(async () => {
    db = await freshDb();
    await db.exec(`
      alter table public.profiles add column if not exists username text;
      alter table public.profiles add column if not exists is_public boolean not null default true;
      alter table public.profiles add column if not exists is_admin boolean not null default false;
      create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
        select coalesce((select p.is_admin from public.profiles p where p.user_id = auth.uid()), false) $$;
      create table if not exists public.garages (user_id uuid primary key, data jsonb);
      create table if not exists public.stories (id serial primary key, user_id uuid, username text, title text, body text, images jsonb);
      alter table public.stories enable row level security;
      create policy stories_select on public.stories for select using (true);
      create table if not exists public.catalog (key text primary key, brand text, name text, year text, image text, variants jsonb, added_by uuid, created_at timestamptz default now());
      grant select, insert, update on public.catalog, public.garages, public.stories to authenticated, anon;`);
    const sql = lee('supabase/rendimiento-y-reglas.sql');
    await db.exec(sql); await db.exec(sql);   // se puede repetir
  });
  const mete = (who, [b, n, y], image = FOTO) => as(db, who, tx => tx.query('insert into public.catalog(key,brand,name,year,image,added_by) values ($1,$2,$3,$4,$5,$6)', [`${b}|${n}|${y}`, b, n, y, image, who === 'admin' ? ADMIN : USER]));
  test('decide lo mismo que la página', async () => {
    for (const c of SI) await mete('user', c);
    for (const c of NO) await assert.rejects(mete('user', c), /catalogo:/, c.join(' '));
    await assert.rejects(mete('user', SI[0], 'data:image/png;base64,x'), /falta foto/);
  });
  test('la administradora sí puede, y la marca nueva queda dada de alta', async () => {
    await as(db, 'admin', async tx => {
      await tx.query(`insert into public.catalog(key,brand,name,year,image,added_by) values ('k','Marca Nueva','X','2020',$1,$2)`, [FOTO, ADMIN]);
      const { rows } = await tx.query(`select 1 from public.marcas where nombre='Marca Nueva'`); assert.equal(rows.length, 1);
    });
  });
  test('un coche viejo que hoy no pasaría se puede seguir completando con fotos', async () => {
    await db.exec(`alter table public.catalog disable trigger catalogo_reglas; insert into public.catalog(key,brand,name,year,image,added_by) values ('viejo','Otra','Cosa','','${FOTO}','${USER}'); alter table public.catalog enable trigger catalogo_reglas;`);
    await as(db, 'user', tx => tx.query(`update public.catalog set variants='[]'::jsonb where key='viejo'`));
    await assert.rejects(as(db, 'user', tx => tx.query(`update public.catalog set name='vendo rolex' where key='viejo'`)), /catalogo:/);
  });
  test('cifras de la comunidad: solo garages públicos, sin notas, precios raros no truenan', async () => {
    const cars = n => JSON.stringify({ cars: Array.from({ length: n }, (_, i) => ({ id: 'c' + i, brand: 'Ferrari', name: 'F' + i, price: i === 0 ? 'mucho' : 100, notes: 'privado', specs: [{ images: [FOTO, 'data:image/png;base64,AAAA'] }] })) });
    const u = i => `00000000-0000-4000-8000-0000000001${String(i).padStart(2, '0')}`;
    await db.query(`insert into public.profiles(user_id,username,is_public) values ($1,'ana',true),($2,'beto',true),($3,'oculto',false)`, [u(1), u(2), u(3)]);
    await db.query('insert into public.garages values ($1,$4),($2,$5),($3,$6)', [u(1), u(2), u(3), cars(9), cars(2), cars(50)]);
    const { rows: [{ r }] } = await as(db, 'anon', tx => tx.query('select public.cc_comunidad(5) r'));
    assert.equal(r.n, 2); assert.equal(r.coches, 11); assert.equal(r.valor, 900);
    assert.equal(r.destacada.username, 'ana'); assert.equal(r.destacada.cars.length, 9);
    assert.ok(!JSON.stringify(r).includes('base64'), 'sin fotos incrustadas'); assert.ok(!JSON.stringify(r).includes('privado') && !JSON.stringify(r).includes('oculto'));
  });
  test('historias: cada quien edita la suya, sin poder cambiar el autor', async () => {
    await db.query(`insert into public.stories(user_id,username,title) values ($1,'yo','mía'),($2,'otro','ajena')`, [USER, ADMIN]);
    const edita = who => as(db, who, async tx => (await tx.query(`update public.stories set images='["x"]' returning title`)).rows.map(r => r.title).sort());
    assert.deepEqual(await edita('user'), ['mía']);
    assert.deepEqual(await edita('admin'), ['ajena', 'mía']);
    await assert.rejects(edita('anon'), /permission denied/);
    await assert.rejects(as(db, 'user', tx => tx.query(`update public.stories set username='famoso'`)), /permission denied/);
  });
  test('tope de la IA: por persona y total; nadie lo mueve desde la página', async () => {
    const pide = (n, t) => db.query('select public.ia_consumir($1,$2,$3) ok', [USER, n, t]).then(r => r.rows[0].ok);
    assert.deepEqual([await pide(2, 10), await pide(2, 10), await pide(2, 10), await pide(9, 2)], [true, true, false, false]);
    for (const who of ['anon', 'user', 'admin']) await assert.rejects(as(db, who, tx => tx.query('select public.ia_consumir($1,1,1)', [USER])), /permission denied/);
    await assert.rejects(as(db, 'user', tx => tx.query(`select public.ficha_guardar('a','a','a',null,1,1,'{}','x','[]')`)), /permission denied/);
  });
  test('fichas: se juntan colores y solo se llenan huecos', async () => {
    const g = (f, c) => db.query(`select public.ficha_guardar('ferrari f40','Ferrari','F40',null,1987,1992,$1,$2,'["Rines Speedline"]')`, [JSON.stringify(f), c]);
    await g({ hp: 478, motor: null }, 'Rosso Corsa'); await g({ hp: 999, motor: 'V8 2.9 L' }, 'Giallo Modena'); await g({ hp: 1 }, 'Rosso Corsa');
    const { rows: [f] } = await db.query(`select * from public.fichas_autos where clave='ferrari f40'`);
    assert.equal(f.ficha.hp, 478); assert.equal(f.ficha.motor, 'V8 2.9 L'); assert.equal(f.colores.length, 2); assert.equal(f.detalles.length, 1); assert.equal(f.veces, 3);
  });
});

describe('leer un texto pegado', () => {
  const lee1 = t => plain(P.leerTexto(t, P.MODELS));
  test('títulos, ligas y nombres de archivo', () => {
    assert.deepEqual(lee1('Ferrari 458 Speciale 2014 Rosso Corsa $9,500,000 MXN 12,000 km'), { km: 12000, precio: 9500000, moneda: 'MXN', marca: 'Ferrari', modelo: '458 Speciale', anio: '2014', color: 'Rosso Corsa' });
    assert.deepEqual(lee1('BMW 2002 Turbo 1974'), { marca: 'BMW', modelo: '2002 Turbo', anio: '1974' });
    assert.deepEqual(lee1('ferrari-f40-1990.jpg'), { marca: 'Ferrari', modelo: 'F40', anio: '1990' });
    assert.equal(lee1('2015 Porsche 911 GT3 RS - Lava Orange | duPont Registry').color, 'Lava Orange');
    assert.equal(lee1('458 speciale').marca, 'Ferrari');
    assert.equal(lee1('Peugeot 205 GTI 1.9 1990 rojo').modelo, '205 GTI 1.9');
    assert.equal(lee1('lambo huracan 2016 5.2 mdp').precio, 5200000);
    assert.equal(lee1('https://auto.mercadolibre.com.mx/MLM-1301536240-ford-mustang-23-coupe-at-_JM').modelo, 'Mustang');
    assert.equal(lee1('IMG_2034.jpg'), null); assert.equal(lee1('hola que tal'), null);
  });
  test('ficha: la versión más específica, la generación por año y sin confundir Mustang GT con Ford GT', () => {
    const f = (...a) => P.buscarFicha(...a)?.modelo ?? null;
    assert.equal(f('Ferrari', '458 Speciale A', 2015), '458 Speciale A');
    assert.equal(f('Porsche', '911 Turbo S', 2021), '992 Turbo S');
    assert.equal(f('BMW', 'M3', 2003), 'M3 E46');
    assert.equal(f('Ford', 'Mustang GT', 2018), null); assert.equal(f('Ford', 'GT', 2018), 'GT');
    assert.equal(f('Porsche', '944', 1991), null);
  });
});

describe('garage editado mientras llegaba la nube', () => {
  const c = (id, name) => ({ id, name });
  const g = (...cars) => ({ cars, irlCars: [], top100: {}, theme: 'paddock' });
  const names = r => plain(r.cars).map(x => x.name).sort();
  test('no se pierde nada de ningún lado', () => {
    const base = g(c(1, 'a'), c(2, 'b'), c(3, 'c'));
    assert.deepEqual(names(P.mergeGarage(base, g(c(1, 'a'), c(2, 'b'), c(3, 'c'), c(4, 'nuevo aquí')), g(c(1, 'a'), c(2, 'b'), c(3, 'c'), c(5, 'nuevo allá')))), ['a', 'b', 'c', 'nuevo allá', 'nuevo aquí']);
    assert.deepEqual(names(P.mergeGarage(base, g(c(1, 'a2'), c(2, 'b'), c(3, 'c')), g(c(1, 'a'), c(2, 'b9'), c(3, 'c')))), ['a2', 'b9', 'c'], 'cada edición gana en su coche');
    assert.deepEqual(names(P.mergeGarage(base, g(c(1, 'a'), c(2, 'b')), base)), ['a', 'b'], 'lo que borré aquí');
    assert.deepEqual(names(P.mergeGarage(base, base, g(c(1, 'a')))), ['a'], 'lo que borré en el otro equipo');
    assert.deepEqual(names(P.mergeGarage(base, g(c(1, 'a'), c(2, 'editado'), c(3, 'c')), g(c(1, 'a'), c(3, 'c')))), ['a', 'c', 'editado'], 'borrado allá, editado aquí: se conserva');
  });
});
