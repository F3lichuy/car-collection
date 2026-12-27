// Mantenimiento de la base, a mano desde Actions → "Base · mantenimiento" (en seco por omisión).
// Todo va en UNA transacción: copia previa → supabase/rendimiento-y-reglas.sql → prueba de guardado → quitar del
// catálogo los coches sin ninguna foto. Si algo no cuadra se deshace completo. No toca los garages de nadie.
// La copia queda en el esquema privado "respaldo" (la página no lo ve).
//   Deshacer la limpieza:  insert into public.catalog select * from respaldo.catalog_AAAAMMDD on conflict do nothing;
//   Quitar las reglas:     drop trigger catalogo_reglas on public.catalog;
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SIN_FOTO = `coalesce(c.image,'') = '' and coalesce(c.variants::text,'') !~ '"(https?:|data:image)'`;
const una = async (q, t, p) => (await q(t, p))[0];

// q(texto, params?) → filas. Debe ser siempre la misma conexión.
export async function mantenimiento(q, { sql, sello, seco = true, marcas = [], log = console.log }) {
  if (!/^\d{8}$/.test(sello)) throw new Error('sello inválido');
  await q('begin');
  try {
    await q(`set local lock_timeout = '10s'`);
    const cuenta = async () => una(q, `select (select count(*)::int from public.catalog) as catalogo, (select count(*)::int from public.stories) as historias, (select count(*)::int from public.garages) as garages`);
    const antes = await cuenta(); log('antes', JSON.stringify(antes));
    // cómo está la base (solo permisos y columnas; nada de datos)
    for (const r of await q(`select 'función '||p.oid::regprocedure::text||' definer='||p.prosecdef as x from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname !~ '^(mx_|cc_|gtrgm|similarity|word_|strict_|show_|set_limit|gin_)' order by 1`)) log(r.x);
    for (const r of await q(`select 'política '||tablename||'.'||policyname||' '||cmd||' '||roles::text||' using '||coalesce(qual,'-')||' check '||coalesce(with_check,'-') as x from pg_policies where schemaname='public' and tablename !~ '^mx_' order by 1`)) log(r.x);
    for (const r of await q(`select 'columnas '||table_name||': '||string_agg(column_name||' '||data_type,', ' order by ordinal_position) as x from information_schema.columns where table_schema='public' and table_name in ('catalog','stories','profiles','garages') group by table_name`)) log(r.x);
    // 1. copia
    await q('create schema if not exists respaldo'); await q('revoke all on schema respaldo from public');
    for (const t of ['catalog', 'stories']) {
      await q(`create table if not exists respaldo.${t}_${sello} as table public.${t}`);
      const { n } = await una(q, `select count(*)::int as n from respaldo.${t}_${sello}`);
      if (n < antes[t === 'catalog' ? 'catalogo' : 'historias']) throw new Error(`copia incompleta de ${t}`);
      log('copia', t, n);
    }
    // 2. cambios
    await q(sql);
    for (const m of marcas) await q('insert into public.marcas(nombre) values ($1) on conflict do nothing', [m]);
    // 3. ¿se sigue pudiendo guardar, y las reglas frenan lo que deben? (como una persona cualquiera; no deja rastro)
    const quien = await una(q, `select p.user_id::text as id from public.profiles p where not coalesce(p.is_admin,false) limit 1`);
    if (!quien) throw new Error('no hay cuenta normal para probar');
    const prueba = async (marca, nombre) => {
      await q('savepoint p');
      try {
        await q(`select set_config('request.jwt.claim.sub',$1,true), set_config('request.jwt.claims',$2,true)`, [quien.id, JSON.stringify({ sub: quien.id, role: 'authenticated' })]);
        await q('set local role authenticated');
        const k = `zz-prueba-${nombre}`.toLowerCase(), v = [k, marca, nombre, '1999', 'https://x.supabase.co/a.jpg', quien.id];
        await q('insert into public.catalog(key,brand,name,year,image,added_by) values ($1,$2,$3,$4,$5,$6)', v);
        await q('insert into public.catalog(key,brand,name,year,image,added_by) values ($1,$2,$3,$4,$5,$6) on conflict (key) do update set image=excluded.image', v);   // volver a guardar
        return 'entra';
      } catch (e) { return e.message; } finally { await q('rollback to savepoint p'); }
    };
    const bien = await prueba('Porsche', '996.1 GT3 prueba'), mal = await prueba('Porsche', 'vendo barato whatsapp');
    log('prueba válida:', bien, '| prueba de anuncio:', mal);
    if (bien !== 'entra') throw new Error('no se puede guardar un coche válido: ' + bien);
    if (!/^catalogo:/.test(mal)) throw new Error('la regla no frenó un anuncio: ' + mal);
    const { r } = await una(q, 'select public.cc_comunidad(1) as r'); log('cifras de Inicio', JSON.stringify({ n: r.n, coches: r.coches, historias: r.historias }));
    // 4. coches sin ninguna foto
    const fuera = await q(`delete from public.catalog c where ${SIN_FOTO} returning c.brand, c.name, c.year`);
    if (fuera.length > antes.catalogo * 0.15) throw new Error(`se quitarían ${fuera.length} de ${antes.catalogo}: demasiados, no se hace`);
    for (const f of fuera) log('sin foto, fuera:', [f.brand, f.name, f.year].filter(Boolean).join(' '));
    const despues = await cuenta(); log('después', JSON.stringify(despues));
    if (despues.catalogo !== antes.catalogo - fuera.length || despues.historias !== antes.historias || despues.garages !== antes.garages) throw new Error('las cuentas no cuadran');
    if (seco) { await q('rollback'); log('EN SECO: todo se deshizo'); }
    else { await q(`notify pgrst, 'reload schema'`); await q('commit'); log('APLICADO'); }
    return { antes, despues, fuera: fuera.length };
  } catch (e) { await q('rollback').catch(() => {}); throw e; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: postgres } = await import('postgres');
  const { dbOptions } = await import('../core/dburl.mjs');
  if (!process.env.SUPABASE_DB_URL) { console.error('Falta SUPABASE_DB_URL (secret de GitHub).'); process.exit(2); }
  const pg = postgres({ ...dbOptions(process.env.SUPABASE_DB_URL), max: 1, prepare: false, idle_timeout: 5, onnotice: () => {} }), c = await pg.reserve();
  try {
    await mantenimiento((t, p) => c.unsafe(t, p), { sql: readFileSync(new URL('../../supabase/rendimiento-y-reglas.sql', import.meta.url), 'utf8'),
      sello: new Date().toISOString().slice(0, 10).replace(/-/g, ''), seco: process.env.APLICAR !== 'si', marcas: ['DS Automobiles'] });
  } catch (e) { console.error('NO SE APLICÓ NADA:', e.message); process.exitCode = 1; }
  finally { c.release(); await pg.end({ timeout: 5 }); }
}
