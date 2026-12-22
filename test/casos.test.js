import test from 'node:test';
import assert from 'node:assert/strict';
import { informe, peticion, seccion, salida, extraer, solo, todo, ejemplo } from './ayuda.js';
import { redondear, noEncontrados } from '../js/formato.js';

const una = (t) => extraer(t).peticiones[0];

test('redondea sobre el texto, sin errores de coma flotante', () => {
  for (const [v, d, e] of [['1.005', 2, '1.01'], ['30.79', 1, '30.8'], ['2.675', 2, '2.68'], ['9.95', 1, '10'], ['132.00', 0, '132'],
    ['-0.25', 1, '-0.3'], ['7.351', 2, '7.35'], ['0.3', 0, '0.3'], ['<0.04', 1, '<0.04'], ['>90', 0, '>90'], ['100', 0, '100'], ['0.0', 1, '0']]) {
    assert.equal(redondear(v, d), e, v);
  }
});

test('conserva < y >, también en los exámenes en miles', () => {
  assert.equal(salida(informe('Procalcitonina <0.5 ng/ml Velocidad de Filtración Glomerular (MDRD4) >90 >90 Calculado Recuento plaquetas < 10 10^3/uL')),
    'PQ <10.000, Proca <0.5, VFG >90');
});

test('valor con signo: solo se marca alterado si es seguro', () => {
  const alt = (v) => una(informe(`Glucosa ${v} mg/dl 70 - 100 Hexoquinasa`)).filas[0].alterado;
  assert.deepEqual(['<60', '<90', '>100', '>90'].map(alt), ['↓', null, '↑', null]);
});

test('el asterisco después del método es de la fila anterior', () => {
  const f = una(informe('Neutrófilos % 81.00 % Citometría de flujo fluorescente * Linfocitos % 12.00 % Citometría de flujo fluorescente')).filas;
  assert.deepEqual(f.map((x) => x.alterado), ['*', null]);
});

test('unidad inesperada: avisa en vez de informar un número equivocado', () => {
  const p = una(informe('Creatinina 88 umol/L Recuento de Leucocitos 9200 /uL'));
  assert.deepEqual([p.filas, p.revisar], [[], ['crea', 'leu']]);
});

test('examen repetido con valores distintos: muestra ambos y avisa', () => {
  const t = informe('Potasio 3.10 mEq/L Potasio 6.00 mEq/L');
  assert.equal(salida(t), 'K ¿3.1 o 6?');
  assert.match(extraer(t).avisos.join(), /K .*más de una vez/);
  assert.deepEqual(extraer(informe('Potasio 3.10 mEq/L Potasio 3.1 mEq/L')).avisos, []);
});

test('orina: no se mezcla con sangre y queda en no reconocidos', () => {
  const p = una(peticion(seccion('Creatinina 1.0 mg/dl') + ' ' + seccion('Creatinina 80 mg/dl pH 6.0 pH Glucosa 5 mg/dl', { muestra: 'ORINA' })));
  assert.deepEqual(p.filas.map((f) => [f.id, f.valor]), [['crea', '1.0']]);
  assert.deepEqual(p.revisar, []);
  assert.match(p.noReconocidos.join(), /ORINA.*Creatinina 80/);
});

test('orina nombrada dentro de una sección de sangre tampoco se confunde', () => {
  for (const n of ['Creatinina urinaria 80 mg/dl', 'Creatinina en orina 80 mg/dl', 'Orina creatinina 80 mg/dl', 'Clearance de creatinina 80 mg/dl',
    'Creatinina 80 mg/dl (orina)', 'Colesterol no HDL 80 mg/dl', 'Relación proteína/creatinina 80 mg/dl', 'Microalbúmina 80 mg/dl']) {
    const p = una(informe(`Sodio 140 mEq/L ${n}`));
    assert.deepEqual([p.filas.map((f) => f.id), p.revisar, p.noReconocidos.length], [['na'], [], 1], n);
  }
});

test('texto simple sin secciones: lo que sigue a "orina completa" se descarta', () => {
  const t = 'Toma Muestra: 05/02/2026\nCREATININA * 1,2 mg/dL\nHEMOGLOBINA h 17.5 g/dL\nORINA COMPLETA\npH 6.0\nCREATININA 80 mg/dL';
  assert.equal(salida(t, { fecha: true }), '05/02: Hb 17.5, Crea 1.2');
});

test('fila o sección desconocida: se muestra el texto original', () => {
  const p = una(peticion(seccion('Potasio 3.10 mEq/L 3.50 - 5.10 3.60 Potenciometría indirecta Lactato 2.1 mmol/L 0.5 - 2.2 Calculado') + ' ' +
    seccion('HIV No reactivo', { titulo: 'ESTUDIOS INMUNOLOGICOS' })));
  assert.deepEqual(p.filas.map((f) => f.id), ['k']);
  assert.match(p.noReconocidos[0], /^Lactato 2\.1 mmol\/L/);
  assert.match(p.noReconocidos[1], /HIV No reactivo/);
});

test('resultados fuera de una sección reconocible: avisa', () => {
  assert.deepEqual(una(peticion('SERVICIO DE ORIGEN Potasio 6.1 mEq/L ' + seccion('Sodio 140 mEq/L'))).revisar, ['k']);
});

test('gases arteriales y venosos no se mezclan', () => {
  const g = (m, ph) => seccion(`pH ${ph} pH`, { titulo: 'ESTUDIOS GASES SANGUINEOS GASES ' + m, muestra: m });
  const t = peticion(g('SANGRE ARTERIAL', '7.40') + ' ' + g('SANGRE VENOSA', '7.35'));
  assert.equal(salida(t), 'GSA: pH 7.4, GSV: pH 7.35');
  assert.deepEqual(extraer(t).avisos, []);
});

test('dos peticiones del mismo día llevan hora y no se fusionan', () => {
  const t = informe('Potasio 3 mEq/L', { numero: 2, toma: '10/03/2026 16:30:00' }) + '\n' + informe('Potasio 4 mEq/L', { numero: 1 });
  assert.equal(salida(t, { fecha: true }), '10/03 08:00: K 4\n10/03 16:30: K 3');
});

test('variante A: si las fechas difieren usa la toma, la más antigua tras el nacimiento', () => {
  const t = `Nº Petición: 5 76 0001: X RUN Sexo: 11111111-1 Mujer 00:20:10 23:50:00 01/01/1950 11/03/2026 10/03/2026 11/03/2026 01:30:00 Edad: 10/03/2026 23:00:00 UTM ${seccion('Potasio 4 mEq/L')}`;
  assert.deepEqual([una(t).fecha, una(t).hora], ['10/03/2026', '23:50']);
});

test('sin fecha de toma: no inventa y avisa', () => {
  const r = extraer('Potasio 4 mEq/L 01/01/1950');
  assert.equal(r.peticiones[0].fecha, null);
  assert.match(r.avisos.join(), /fecha de toma/);
});

test('varias fechas de toma en un mismo bloque: avisa', () => {
  assert.match(extraer('Toma Muestra: 05/02/2026 Potasio 4 mEq/L Toma Muestra: 06/02/2026 Sodio 140 mEq/L').avisos.join(), /varias fechas/);
});

test('más de un RUN: avisa sin mostrarlo', () => {
  const r = extraer(informe('Potasio 4 mEq/L') + '\n' + informe('Potasio 5 mEq/L', { numero: 2, run: '22222222-2' }));
  assert.match(r.avisos.join(), /pacientes distintos/);
  assert.doesNotMatch(JSON.stringify(r), /22222222|11111111/);
});

test('la misma petición pegada dos veces sale una sola vez', () => {
  assert.equal(salida(ejemplo + '\n' + ejemplo), salida(ejemplo));
});

test('saltos de línea, espacios duros y U+2028 dentro del texto no afectan', () => {
  assert.equal(salida(ejemplo.replaceAll(' ', '\n')), salida(ejemplo));
  assert.equal(salida(ejemplo.replaceAll(' ', '\u00a0\u2028')), salida(ejemplo));
  assert.equal(salida(ejemplo.normalize('NFD')), salida(ejemplo));
});

test('opciones de formato', () => {
  const t = informe('Hemoglobina 12.6 g/dl Recuento de Leucocitos 9.20 10^3/uL Neutrófilos % 81.00 % Potasio * 3.10 mEq/L 3.50 - 5.10');
  assert.equal(salida(t, { etiquetaHb: 'Hg', etiquetaLeucocitos: 'GB', dosPuntos: true }), 'Hg: 12.6, GB: 9200 (N: 81%), K: 3.1');
  assert.equal(salida(t, { mayusculas: true }), 'HB 12.6, LEU 9200 (N 81%), K 3.1');
  assert.equal(salida(t, { flechas: true }), 'Hb 12.6, Leu 9200 (N 81%), K 3.1↓');
  assert.equal(salida(t, { saltos: true, fecha: true }), '10/03:\nHb 12.6, Leu 9200 (N 81%)\nK 3.1');
});

test('electrolitos agrupados respetan la selección', () => {
  const t = informe('Sodio 140 mEq/L Potasio 4 mEq/L Cloro 100 mEq/L');
  assert.equal(salida(t, { electrolitos: 'ELP' }, { ...todo, cl: false }), 'Na/K 140/4');
});

test('lista los seleccionados que no están, sin escribirlos en el resultado', () => {
  const t = informe('Potasio 4 mEq/L Sodio Hemolizado');
  assert.deepEqual(noEncontrados(extraer(t).peticiones, solo('k', 'na', 'mg')), ['mg']);
  assert.equal(salida(t, {}, solo('k', 'na', 'mg')), 'K 4');
});

test('texto vacío o ajeno', () => {
  assert.deepEqual(extraer('').peticiones, []);
  assert.deepEqual(extraer('hola, esto no es un informe').peticiones, []);
});

test('un texto largo y ajeno no congela la página', () => {
  const inicio = performance.now();
  extraer(informe('Sodio 140 mEq/L ' + 'palabra '.repeat(4000)));
  assert.ok(performance.now() - inicio < 500);
});
