// Mantenimiento de la base: copia, reglas y limpieza de coches sin foto, o nada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freshDb, ADMIN, USER } from './helpers/db.mjs';
import { mantenimiento } from '../scripts/base-mantenimiento.mjs';

const sql = readFileSync(new URL('../../supabase/rendimiento-y-reglas.sql', import.meta.url), 'utf8');
async function base() {
  const db = await freshDb();
  await db.exec(`
    alter table public.profiles add column if not exists username text;
    alter table public.profiles add column if not exists is_public boolean not null default true;
    alter table public.profiles add column if not exists is_admin boolean not null default false;
    create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
      select coalesce((select p.is_admin from public.profiles p where p.user_id = auth.uid()), false) $$;
    create table if not exists public.garages (user_id uuid primary key, data jsonb);
    create table if not exists public.stories (id serial primary key, user_id uuid, username text, title text, body text, images jsonb);
    create table if not exists public.catalog (key text primary key, brand text, name text, year text, image text, variants jsonb, added_by uuid, created_at timestamptz default now());
    grant select, insert, update on public.catalog, public.garages, public.stories to authenticated, anon;
    insert into public.stories(title) values ('una');
    insert into public.catalog(key,brand,name,year,image,variants) select 'k'||i,'Ferrari','F'||i,'1990','https://x/a.jpg','[]' from generate_series(1,20) i;
    insert into public.catalog(key,brand,name,year,image,variants) values ('sin','Ferrari','Sin foto','1990','','[]'), ('nula','Ferrari','Nula','1990',null,null), ('var','Ferrari','Foto en version','1990','','[{"image":"https://x/b.jpg"}]');`);
  const { rows } = await db.query('select user_id::text id, is_admin from public.profiles');
  if (!rows.some(r => !r.is_admin)) await db.query('insert into public.profiles(user_id,is_admin) values ($1,false) on conflict (user_id) do update set is_admin=false', [USER]);
  const q = async (t, p) => p ? (await db.query(t, p)).rows : (await db.exec(t)).at(-1)?.rows ?? [];
  return { db, q, n: async t => (await db.query(`select count(*)::int n from ${t}`)).rows[0].n };
}
const op = { sql, sello: '20261228', marcas: ['DS Automobiles'], log: () => {} };

test('en seco no deja nada; aplicado quita solo los que no tienen ninguna foto y guarda copia', async () => {
  const { db, q, n } = await base();
  assert.equal((await mantenimiento(q, { ...op })).fuera, 2);
  assert.equal(await n('public.catalog'), 23); await assert.rejects(n('public.marcas')); await assert.rejects(n('respaldo.catalog_20261228'));
  assert.equal((await mantenimiento(q, { ...op, seco: false })).fuera, 2);
  assert.equal(await n('public.catalog'), 21); assert.equal(await n('respaldo.catalog_20261228'), 23); assert.equal(await n(`public.catalog where key='var'`), 1);
  assert.equal(await n(`public.catalog where key like 'zz-%'`), 0, 'la prueba no deja rastro'); assert.equal(await n(`public.marcas where nombre='DS Automobiles'`), 1);
  const s = await db.query(`select has_schema_privilege('anon','respaldo','usage') a, has_schema_privilege('authenticated','respaldo','usage') b`); assert.deepEqual(s.rows[0], { a: false, b: false });
  assert.equal((await mantenimiento(q, { ...op, seco: false })).fuera, 0, 'se puede repetir'); assert.equal(await n('respaldo.catalog_20261228'), 23, 'la copia original no se pisa');
});
test('si quitaría demasiados o algo falla, no se hace nada', async () => {
  const { db, q, n } = await base();
  await db.exec(`update public.catalog set image='' where key like 'k1%'`);
  await assert.rejects(mantenimiento(q, { ...op, seco: false }), /demasiados/); assert.equal(await n('public.catalog'), 23); await assert.rejects(n('public.marcas'));
  await assert.rejects(mantenimiento(q, { ...op, seco: false, sql: 'select 1/0' })); await assert.rejects(n('respaldo.catalog_20261228'));
});
