// Registro de coches (registro/*.json y js/registro.js): nada sin foto, años con sentido, búsqueda y direcciones de fotos.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const RAIZ = new URL('../../', import.meta.url), lee = f => readFileSync(new URL(f, RAIZ), 'utf8'), json = f => JSON.parse(lee(f));
const indice = json('registro/indice.json'), buscar = json('registro/buscar.json'), HOY = +indice.hecho.slice(0, 4);
const marcas = indice.marcas.map(m => ({ marca: m[0], archivo: m[1], n: m[2], filas: json(`registro/m/${m[1]}.json`) }));
const app = lee('js/app.js'), base = lee('js/base.js'), trozo = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(i, s.indexOf(b, i) + b.length); };
const ctx = vm.createContext({ URL, console, Event: class {}, window: { devicePixelRatio: 1 }, sessionStorage: { getItem: () => null }, document: { addEventListener() {} }, navigator: { onLine: true }, fetch: async u => ({ ok: true, json: async () => json(u) }) });
vm.runInContext([lee('js/reglas.js'), lee('js/autos.js'), lee('js/generaciones.js'), lee('js/clasificador.js'), app.match(/(?:const|function) fzNorm[^\n]*(?:\n(?!const|function|\/)[^\n]*)*/)[0], trozo(app, 'var MK_ERAS=', '];\n'),
  trozo(base, 'const WSRV=', 'addEventListener("load"').replace(/\n[^\n]*$/, ''), lee('js/registro.js'), 'globalThis.P={rgCarga,rgBusca,rgFila,rgFoto,rgCredito,rgAnios,th,thOrig};'].join('\n'), ctx);
const P = ctx.P;

describe('registro: los datos', () => {
  test('ningún coche sin foto, y la foto apunta a donde Commons la guarda', () => {
    for (const { marca, filas } of marcas) for (const r of filas) {
      const m = String(r[1]).match(/^([0-9a-f]{2})\/(.+\.(?:jpe?g|png|webp))$/i); assert.ok(m, `${marca} ${r[0]}: ${r[1]}`);
      assert.equal(createHash('md5').update(m[2]).digest('hex').slice(0, 2), m[1], m[2]);
    }
  });
  test('cuentas, nombres y años', () => {
    let total = 0; assert.equal(new Set(marcas.map(m => m.marca)).size, marcas.length, 'marcas repetidas');
    marcas.forEach(({ marca, n, filas }, i) => {
      assert.equal(filas.length, n, marca); total += n; const visto = new Set();
      assert.deepEqual(buscar[i].map(x => x[0]), filas.map(x => x[0]), 'el buscador va en el mismo orden: ' + marca);
      for (const [nombre, , a, z, t] of filas) {
        assert.ok(nombre && nombre.length <= 90 && !/\\u|https?:/.test(nombre), marca + ' ' + nombre);
        if (a) assert.ok(a >= 1880 && a <= HOY + 2, `${marca} ${nombre} ${a}`);
        if (z) assert.ok(z === 9999 || (z >= (a || 0) && z <= HOY + 2), `${marca} ${nombre} ${a}–${z}`);
        assert.ok(!t || t === 'c' || t === 'r'); const k = nombre + '|' + (a || ''); assert.ok(!visto.has(k), `repetido: ${marca} ${k}`); visto.add(k);
      }
    });
    assert.equal(total, indice.total); assert.ok(total > 10000); assert.equal(readdirSync(new URL('registro/m/', RAIZ)).length, marcas.length, 'archivos sueltos');
  });
  test('están los que tienen que estar', () => {
    const tiene = (m, n) => marcas.find(x => x.marca === m)?.filas.some(r => r[0] === n);
    for (const [m, n] of [['Ferrari', 'F40'], ['Ferrari', '250 GTO'], ['Lamborghini', 'Miura'], ['Porsche', '911'], ['Porsche', '996'], ['Lancia', 'Stratos'], ['BMW', 'M1'], ['Toyota', 'Corolla'], ['Citroën', '2CV'], ['Honda', 'NSX']]) assert.ok(tiene(m, n), m + ' ' + n);
  });
});

describe('registro: la página', () => {
  const nombres = (q, n = 5) => P.rgBusca(q, n).map(([, i, j]) => marcas[i].marca + ' ' + buscar[i][j][0]);
  test('buscar', async () => {
    await P.rgCarga();
    assert.equal(nombres('miura')[0], 'Lamborghini Miura'); assert.equal(nombres('ferrari f40')[0], 'Ferrari F40'); assert.equal(nombres('996')[0], 'Porsche 996');
    assert.ok(!nombres('996', 100).some(x => /1996/.test(x)), '996 no es 1996'); assert.ok(nombres('gt3rs').some(x => x.includes('GT3 RS')), 'sin espacios');
    assert.ok(nombres('mustang 1967').length && P.rgBusca('mustang 1967').every(([, i, j]) => buscar[i][j][1] <= 1967 && (buscar[i][j][2] || buscar[i][j][1]) >= 1967), 'por año');
    assert.equal(P.rgBusca('zzzz').length, 0);
    const [, i, j] = P.rgBusca('miura', 1)[0], f = await P.rgFila(i, j); assert.equal(f.marca, 'Lamborghini'); assert.ok(f.r[1]);
  });
  test('fotos: miniatura de Wikimedia y, si no existe, la original', () => {
    const o = P.rgFoto('a1/1970_Fiat_500_L_--_2011_DC_1.jpg'), t = P.th(o, 360);
    assert.equal(o, 'https://upload.wikimedia.org/wikipedia/commons/a/a1/1970_Fiat_500_L_--_2011_DC_1.jpg');
    assert.equal(t, 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/1970_Fiat_500_L_--_2011_DC_1.jpg/500px-1970_Fiat_500_L_--_2011_DC_1.jpg');
    assert.equal(P.thOrig(t), o); assert.equal(P.thOrig(o), null, 'no se cicla'); assert.ok(P.th('https://otro.com/a.jpg', 360).startsWith('https://wsrv.nl/'));
    assert.equal(P.rgCredito('a1/Käfer.jpg'), 'https://commons.wikimedia.org/wiki/File:K%C3%A4fer.jpg');
  });
  test('años', () => { assert.equal(P.rgAnios(1964, 9999), '1964–hoy'); assert.equal(P.rgAnios(1984, 1984), '1984'); assert.equal(P.rgAnios(1984, 0), '1984'); assert.equal(P.rgAnios(0, 0), ''); });
});
