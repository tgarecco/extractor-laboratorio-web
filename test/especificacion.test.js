import test from 'node:test';
import assert from 'node:assert/strict';
import { ejemplo, extraer, formatear, OPCIONES, seleccionPorDefecto, EXAMENES } from './ayuda.js';

test('sección 13: salida por defecto del ejemplo ficticio', () => {
  assert.equal(formatear(extraer(ejemplo).peticiones, OPCIONES, seleccionPorDefecto()),
`08/03: Proca 0.9, Crea 2.3, BT 0.7, GOT 41, INR 1.08, TP 14.2s (88%), TTPa 31s, GSV: pH 7.35, pCO2 54, HCO3 27.1, BEB 1.9
10/03: Hb 12.6, Leu 9200 (N 81%), PQ 250.000, PCR 48, Crea 1.15, BUN 22.4, Urea 47.9, VFG 48, Na 138, K 3.1, Cl 101`);
});

test('sección 7: valor, previo y alteración de cada fila', () => {
  const [p2, p1] = extraer(ejemplo).peticiones;
  const plano = (p) => p.filas.map((f) => [f.id, f.valor, f.previo, f.alterado].filter((x) => x !== null).join(' '));
  assert.deepEqual(plano(p1), ['bun 22.40 20.10', 'urea 47.90 43.00', 'crea 1.15 2.3 ↑', 'vfg 48.10 21.30', 'na 138.0 137.0',
    'k 3.10 3.60 ↓', 'cl 101 100', 'pcr 48.00 96.00 ↑', 'leu 9.20 11.00', 'hb 12.6 12.4', 'vcm 90 91', 'rdw 13.80 13.90',
    'rdwsd 44.10 44.00', 'pq 250 241', 'n 81.00 85.00 ↑', 'l 12.00 9.00 ↓', 'ran 7.45 9.35 ↑', 'ral 1.10 0.99']);
  assert.deepEqual(plano(p2), ['crea 2.3 ↑', 'bt 0.7', 'got 41 ↑', 'proca 0.90 ↑', 'ph 7.351', 'pco2 54.00 ↑', 'hco3 27.10',
    'beb 1.90', 'tp 14.2', 'tppct 88', 'inr 1.08', 'ttpa 31.0']);
});

test('el ejemplo no genera falsas alarmas', () => {
  const r = extraer(ejemplo);
  assert.deepEqual(r.avisos, []);
  for (const p of r.peticiones) assert.deepEqual([p.revisar, p.noReconocidos], [[], []]);
});

test('el resultado no contiene datos personales ni número de petición', () => {
  assert.doesNotMatch(JSON.stringify(extraer(ejemplo)), /APELLIDO|11111111|01\/01\/1950|PROFESIONAL|2603100001|2603080002/);
});

test('por defecto: todo marcado salvo el hemograma extendido, los índices COI y parte de la orina', () => {
  const s = seleccionPorDefecto();
  assert.deepEqual(EXAMENES.filter((e) => e.grupo === 'Hemograma' && s[e.id]).map((e) => e.id), ['hb', 'hcto', 'leu', 'n', 'pq']);
  assert.deepEqual(EXAMENES.filter((e) => e.grupo !== 'Hemograma' && !s[e.id]).map((e) => e.id), ['vhccoi', 'hbsagcoi', 'ocolor', 'ouro', 'obili', 'oepi', 'omucus']);
});
