// Informes ficticios con la estructura de los reales: formato antiguo del HIS y variantes del actual.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extraer, formatear, OPCIONES, seleccionPorDefecto, informe, peticion, seccion, salida, todo } from './ayuda.js';

const leer = (n) => readFileSync(new URL(n, import.meta.url), 'utf8');
const antiguo = leer('./ejemplo-antiguo.txt'), actual = leer('./ejemplo-actual.txt');
const resumen = (t) => formatear(extraer(t).peticiones, OPCIONES, seleccionPorDefecto());
const una = (t) => extraer(t).peticiones[0];
const valor = (p, id) => p.filas.find((f) => f.id === id)?.valor;

test('formato antiguo: resumen por defecto', () => {
  assert.equal(resumen(antiguo),
`05/03: Hb 11.2, Hcto 36.5, Leu 150200 (N 6%), PQ 310.000, PCR <0.6, Crea 0.62, BUN 14.1, Urea 30.2, VFG 101, Na 141, K 4.22, Cl 104, Ca 10.3, P 3.1, Á.Ur 2.1, VHC no reactivo, HBsAg no reactivo, QTF-TB <0.35
20/04: Hb 10.4, Hcto 31.2, Leu 2100 (N 30%), PQ 98.000, PCR 150, Proca 1.45, Crea 1.1, Urea 60.1, VFG 52, Na 130, Ca 9.1, Á.Ur 5.4, BT 0.75, BD 0.35, BI 0.4, GOT 47.3, GPT 29.4, FA 176, GGT 61.2, Lip 31.5, Alb 3.6, INR 1.45, TP 18.5s (61%), TTPa 25.1s, OC: Aspecto ligeramente turbio, DU 1.015, pH <=5, Leu negativo, Nitritos negativo, Prot 30, Glu negativo, Cetonas negativo, Hb 80, Leu/campo 0-5, Placas pus no se observa, GR/campo 3-5, Bacterias escasas, Cilindros hialinos escasos, Cristales no se observa, Urocultivo negativo a las 24 horas, Hemocultivo x3 negativo a los 5 días`);
});

test('formato antiguo: avisos', () => {
  const { peticiones: [a, b], avisos } = extraer(antiguo);
  assert.deepEqual(avisos, []); // el RUN del profesional no es de otro paciente
  assert.deepEqual(a.revisar.sort(), ['monabs', 'ral', 'ran']); // "****"
  assert.match(a.noReconocidos.join('\n'), /Muestra rechazada: CLEARANCE CREATININA \(Muestra no llegó al laboratorio\)/);
  assert.equal(a.noReconocidos.length, 2); // el rechazo y las filas con "****"
  assert.deepEqual([b.revisar, b.noReconocidos], [[], []]);
});

test('formato antiguo: la referencia entre las dos líneas del nombre es la referencia', () => {
  const b = extraer(antiguo).peticiones[1];
  const f = (id) => { const { valor, ref, alterado } = b.filas.find((x) => x.id === id); return [valor, ref, alterado]; };
  assert.deepEqual(f('ttpa'), ['25.10', '26.30 - 40.30', '↓']);
  assert.deepEqual(f('got'), ['47.30', '0.00 - 35.00', '↑']);
  assert.deepEqual(f('gpt'), ['29.40', '0.00 - 35.00', null]);
  assert.equal(valor(b, 'rdwsd'), '50.10');
  assert.equal(valor(b, 'vpm'), '11.30');
});

test('formato actual: resumen por defecto', () => {
  assert.equal(resumen(actual),
`12/05: Crea 0.7, BUN 10.2, Urea 21.8, VFG 81, Ca 9.9, P 3.8, Á.Ur 3.7, BT 0.4, BD 0.15, BI 0.25, GOT 61, GPT 88, FA 280, GGT 140, LDH 231, Prot 6.8, Alb 4.3, Glu 108, ColT 210, TG 130, IgA <50, IgG 990, IgM 52.3, IgE 3.2, B2M 3.4
14/07: Hb 11.5, Leu 79400 (N 4%), PQ 190.000, PCR <0.6, Crea 0.9, VFG 61, Ca 14.2, PTH 5.1`);
});

test('formato actual: sin fecha de toma usa la de solicitud y avisa; VHS no realizada no informa el previo', () => {
  const { peticiones: [a, b], avisos } = extraer(actual);
  assert.deepEqual([a.fecha, a.hora, b.fecha, b.hora], ['12/05/2026', '08:09', '14/07/2026', '15:17']);
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], /12\/05\/2026.*solicitud/);
  assert.deepEqual([a.revisar, a.noReconocidos], [[], []]);
  assert.deepEqual(b.revisar, ['vhs']);
  assert.match(b.noReconocidos.join(), /Velocidad eritrosedimentación.*no disponible/);
});

test('muestra antes del título: la orina no se informa como sangre', () => {
  const p = una(peticion('EQUIPO: X MUESTRA PRIMARIA: ORINA ESTUDIOS QUIMICOS RESULTADO UNIDADES DE MEDIDA Creatinina 80 mg/dl Responsable: X'));
  assert.deepEqual(p.filas, []);
  assert.match(p.noReconocidos.join(), /Creatinina 80/);
});

test('no quedan datos personales', () => {
  assert.doesNotMatch(JSON.stringify([extraer(antiguo), extraer(actual)]), /APELLIDO|NOMBRE|11\.?111\.?111|22222222|01\/01\/1950|PROFESIONAL|0000000[12]|260[57]1[24]/);
});

test('pegado dos veces no cambia', () => {
  assert.equal(resumen(antiguo + antiguo), resumen(antiguo));
  assert.equal(resumen(antiguo.replaceAll('\n', ' ')), resumen(antiguo));
});

const cultivo = (r, n = 'I') => `ESTUDIOS DE MICROBIOLOGIA HEMOCULTIVO AEROBICO PERIFERICO ${n} Tipo Muestra : SANGRE PERIFERICO ${n} HEMOCULTIVO AEROBICO ${r} PERIFERICO ${n} VOLUMEN 9,0 ml Responsable : X `;
test('un cultivo que no es claramente negativo no se resume, y se avisa aunque otro frasco sea negativo', () => {
  for (const r of ['Escherichia coli', 'Positivo', 'Negativo a los 5 días de incubación Staphylococcus aureus', 'Se aísla Escherichia coli Negativo a las 24 horas']) {
    const p = una(peticion(cultivo('Negativo a los 5 días de incubación') + cultivo(r, 'II')));
    assert.deepEqual([p.filas.length, p.revisar], [1, ['hemocultivo']], r);
    assert.ok(p.noReconocidos.join().includes(r), r);
  }
});

const orina = (filas) => una(peticion(`ESTUDIOS DE UROANALISIS ORINA COMPLETA Resultado Medida Unidad de Intervalo de Referencia ${filas} Tipo Muestra : ORINA Responsable : X`));
test('orina: resultado faltante se avisa, sin tomar la referencia', () => {
  const p = orina('ASPECTO Claro PH 4.8 - 7.4 NITRITOS Negativo PROTEINAS mg/dL Negativo BACTERIAS /CAMPO No se observa');
  assert.deepEqual([p.filas, p.revisar.length], [[], 5]);
});
test('orina: una fila desconocida se muestra y no contamina la vecina', () => {
  const p = orina('NITRITOS Positivo Negativo BACTERIAS Escasas /CAMPO No se observa LEVADURAS Abundantes /CAMPO No se observa CILINDROS HIALINOS Escasos CILINDROS GRANULOSOS Escasos');
  assert.deepEqual(p.filas.map((f) => [f.id, f.valor]), [['onit', 'positivo'], ['obact', 'escasas']]);
  assert.deepEqual(p.revisar, ['ocil']);
  assert.match(p.noReconocidos.join(), /LEVADURAS Abundantes.*CILINDROS GRANULOSOS Escasos/);
});

test('serología: reactivo e indeterminado', () => {
  const s = (r) => salida(peticion(seccion(`ANTICUERPOS ANTI VIRUS HEPATITIS C (VHC) CUALITATIVO ${r} ECLIA`, { titulo: 'ESTUDIOS DE SEROLOGIA' })));
  assert.deepEqual(['Reactivo', 'Indeterminado', 'No Reactivo'].map(s), ['VHC reactivo', 'VHC indeterminado', 'VHC no reactivo']);
  assert.deepEqual(una(informe('ANTICUERPOS ANTI VIRUS HEPATITIS C (VHC) CUALITATIVO Pendiente')).revisar, ['vhc']);
});
