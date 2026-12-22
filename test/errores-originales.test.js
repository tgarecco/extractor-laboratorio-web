// Un test por cada error de la extensión original.
import test from 'node:test';
import assert from 'node:assert/strict';
import { informe, salida, solo, todo, ejemplo, extraer } from './ayuda.js';
import { cargar, guardar } from '../js/preferencias.js';

test('1. no trunca: 2.3 y 1.15 salen intactos, con y sin redondeo', () => {
  for (const v of ['2.3', '1.15', '0.29', '4.35']) {
    for (const redondear of [true, false]) {
      assert.equal(salida(informe(`Creatinina ${v} mg/dl 0.5 - 0.9 Jaffé cinético`), { redondear }), `Crea ${v}`);
    }
  }
});

test('1. sin redondear conserva el valor tal como lo informó el laboratorio', () => {
  assert.equal(salida(informe('Creatinina 2.30 mg/dl Sodio 138.0 mEq/L'), { redondear: false }), 'Crea 2.30, Na 138.0');
});

test('1. conserva el formato de miles', () => {
  const t = informe('Recuento de Leucocitos 8.50 10^3/uL Recuento plaquetas 250 10^3/uL');
  assert.equal(salida(t), 'Leu 8500, PQ 250.000');
  assert.equal(salida(t, { puntoMiles: true, redondear: false }), 'Leu 8.500, PQ 250.000');
});

test('2. electrolitos incompletos: muestra los disponibles y marca el faltante', () => {
  const t = informe('Sodio 140 mEq/L Potasio 6.5 mEq/L');
  assert.equal(salida(t), 'Na 140, K 6.5');
  assert.equal(salida(t, { electrolitos: 'Na/K/Cl', dosPuntos: true }), 'Na/K/Cl: 140/6.5/--');
  assert.equal(salida(t, { electrolitos: 'ELP' }), 'ELP 140/6.5/--');
});

test('3. cada casilla controla su salida', () => {
  const t = informe('Sodio 140 mEq/L Creatinina 1 mg/dl Proteínas totales 7 g/dl Colesterol total 180 mg/dl ' +
    'Tiempo de Protrombina 14 segundos Índice Internacional Normalizado (INR) 1.1');
  const quitar = (id) => salida(t, {}, { ...todo, [id]: false });
  assert.equal(salida(t), 'Crea 1, Na 140, Prot 7, ColT 180, INR 1.1, TP 14s');
  assert.equal(quitar('na'), 'Crea 1, Prot 7, ColT 180, INR 1.1, TP 14s');
  assert.equal(quitar('inr'), 'Crea 1, Na 140, Prot 7, ColT 180, TP 14s');
  assert.equal(quitar('tp'), 'Crea 1, Na 140, Prot 7, ColT 180, INR 1.1');
  assert.equal(quitar('prot'), 'Crea 1, Na 140, ColT 180, INR 1.1, TP 14s');
  assert.equal(quitar('colt'), 'Crea 1, Na 140, Prot 7, INR 1.1, TP 14s');
});

const memoria = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('4. la selección y las opciones se recuerdan', () => {
  const caja = memoria();
  const p = cargar(caja);
  p.seleccion.na = false; p.seleccion.vcm = true; p.opciones.dosPuntos = true;
  guardar(caja, p);
  assert.deepEqual(cargar(caja), p);
});

test('4. preferencias dañadas o almacenamiento bloqueado vuelven a los valores por defecto', () => {
  const caja = memoria();
  const base = cargar(caja);
  for (const malo of ['{', 'null', '[]', '{"seleccion":null,"opciones":{"etiquetaLeucocitos":"<b>","redondear":"no"}}']) {
    for (const k of ['extractor-preferencias']) caja.m.set(k, malo);
    assert.deepEqual(cargar(caja), base);
  }
  const bloqueada = { getItem() { throw new Error(); }, setItem() { throw new Error(); } };
  assert.deepEqual(cargar(bloqueada), base);
  guardar(bloqueada, base);
});

test('5. marcar exámenes de una categoría no excluye los de otras', () => {
  assert.equal(salida(ejemplo, {}, solo('hb', 'crea', 'ph')), 'Crea 2.3, GSV: pH 7.35\nHb 12.6, Crea 1.15');
});

test('extra: nunca usa la fecha de nacimiento ni mezcla peticiones', () => {
  assert.deepEqual(extraer(ejemplo).peticiones.map((p) => [p.fecha, p.hora]), [['08/03/2026', '11:00'], ['10/03/2026', '08:00']]);
});
