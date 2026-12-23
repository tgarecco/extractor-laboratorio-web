// Cada examen: fila con el nombre del informe, con asterisco, con referencia y valor previo, y salida esperada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { informe, salida, extraer, solo, EXAMENES } from './ayuda.js';

const K = '10^3/uL';
const CASOS = [
  // id, unidad, valor, salida redondeada, nombres en el informe (el primero es el del HIS actual)
  ['hb', 'g/dl', '12.64', 'Hb 12.6', 'Hemoglobina'],
  ['hcto', '%', '36.25', 'Hcto 36.3', 'Hematocrito'],
  ['leu', K, '9.20', 'Leu 9200', 'Recuento de Leucocitos', 'RECUENTO LEUCOCITOS'],
  ['n', '%', '81.50', 'N 82%', 'Neutrófilos %'],
  ['pq', K, '250', 'PQ 250.000', 'Recuento plaquetas', 'RECUENTO DE PLAQUETAS'],
  ['gr', '10^6/uL', '4.10', 'GR 4.1', 'Recuento de eritrocitos'],
  ['vcm', 'fL', '90.4', 'VCM 90', 'VCM- Volumen cospuscular medio', 'VCM - VOLUMEN CORPUSCULAR MEDIO'],
  ['hcm', 'pg', '30.10', 'HCM 30.1', 'HCM - Hb corpuscular media'],
  ['chcm', 'g/dl', '33.6', 'CHCM 34', 'CHCM - Conc. Hb corpuscular media'],
  ['rdw', '%', '13.80', 'RDW 14', 'RDW'],
  ['rdwsd', 'fL', '44.10', 'RDW-SD 44.1', 'RDW-SD'],
  ['vpm', 'fL', '10.20', 'VPM 10.2', 'Volumen plaquetario medio', 'MPV'],
  ['ret', '%', '1.6', 'Ret 2%', 'Reticulocitos'],
  ['l', '%', '12.00', 'L 12%', 'Linfocitos %'],
  ['mon', '%', '5.10', 'Mon 5.1%', 'Monocitos %'],
  ['eos', '%', '0.40', 'Eos 0.4%', 'Eosinófilos %'],
  ['bas', '%', '0.20', 'Bas 0.2%', 'Basófilos %'],
  ['ran', K, '7.45', 'RAN 7450', 'Neutrófilos'],
  ['ral', K, '0.99', 'RAL 990', 'Linfocitos'],
  ['monabs', K, '0.40', 'Mon abs 400', 'Monocitos'],
  ['eosabs', K, '0.04', 'Eos abs 40', 'Eosinófilos'],
  ['basabs', K, '0.02', 'Bas abs 20', 'Basófilos'],
  ['pcr', 'mg/l', '48.00', 'PCR 48', 'Proteína C reactiva (CRP)', 'PROTEINA C REACTIVA'],
  ['proca', 'ng/ml', '0.90', 'Proca 0.9', 'Procalcitonina'],
  ['vhs', 'mm/hr', '20', 'VHS 20', 'VHS', 'Velocidad de Sedimentación', 'Velocidad eritrosedimentación (VHS)'],
  ['crea', 'mg/dl', '1.15', 'Crea 1.15', 'Creatinina'],
  ['bun', 'mg/dl', '30.79', 'BUN 30.8', 'Nitrógeno ureico sangre (BUN)', 'NITROGENO UREICO (BUN)', 'NITROGENO UREICO'],
  ['urea', 'mg/dl', '47.95', 'Urea 48', 'Urea'],
  ['vfg', '', '88.10', 'VFG 88', 'Velocidad de Filtración Glomerular (MDRD4)', 'VFG'],
  ['na', 'mEq/L', '132.00', 'Na 132', 'Sodio', 'ELECTROLITO SODIO'],
  ['k', 'mEq/L', '3.10', 'K 3.1', 'Potasio'],
  ['cl', 'mEq/L', '101.5', 'Cl 102', 'Cloro'],
  ['ca', 'mg/dl', '8.90', 'Ca 8.9', 'Calcio'],
  ['p', 'mg/dl', '3.20', 'P 3.2', 'Fósforo', 'FOSFORO SERICO'],
  ['mg', 'mg/dl', '2.05', 'Mg 2.05', 'Magnesio'],
  ['aur', 'mg/dl', '12.5', 'Á.Ur 12.5', 'Ácido úrico'],
  ['bt', 'mg/dl', '0.70', 'BT 0.7', 'Bilirrubina total'],
  ['bd', 'mg/dl', '0.25', 'BD 0.25', 'Bilirrubina directa'],
  ['bi', 'mg/dl', '0.40', 'BI 0.4', 'Bilirrubina indirecta'],
  ['got', 'U/l', '41', 'GOT 41', 'Aspartato aminotransferasa (ASAT/GOT)', 'ASPARTATO AMINO TRANSFERASA (ASAT/GOT)', 'Transaminasa GOT/ASAT', 'GOT'],
  ['gpt', 'U/l', '38', 'GPT 38', 'Alanina aminotransferasa (ALAT/GPT)', 'Transaminasa GPT/ ALT', 'GPT'],
  ['fa', 'U/l', '120', 'FA 120', 'Fosfatasa alcalina', 'FOSFATASAS ALCALINAS'],
  ['ggt', 'U/l', '60', 'GGT 60', 'Gamma Glutamiltranspeptidasa', 'GAMAGLUTAMIL TRANSFERASA (GGT)'],
  ['ldh', 'U/l', '231.00', 'LDH 231', 'Lactato deshidrogenasa', 'Lactato deshidrogenasa (LDH)', 'LDH'],
  ['amil', 'U/l', '70', 'Amil 70', 'Amilasa'],
  ['lip', 'U/l', '30', 'Lip 30', 'Lipasa'],
  ['prot', 'g/dl', '7.10', 'Prot 7.1', 'Proteínas totales', 'Proteínas'],
  ['alb', 'g/dl', '3.50', 'Alb 3.5', 'Albúmina sangre', 'Albúmina'],
  ['prealb', 'mg/dl', '18.0', 'PreAlb 18', 'Prealbúmina', 'PRE-ALBUMINA'],
  ['glu', 'mg/dl', '95', 'Glu 95', 'Glucosa'],
  ['colt', 'mg/dl', '180', 'ColT 180', 'Colesterol total'],
  ['ldl', 'mg/dl', '110', 'LDL 110', 'Colesterol LDL', 'LDL'],
  ['hdl', 'mg/dl', '45', 'HDL 45', 'Colesterol HDL', 'HDL'],
  ['tg', 'mg/dl', '150', 'TG 150', 'Triglicéridos'],
  ['pth', 'pg/ml', '5.10', 'PTH 5.1', 'Paratohormona'],
  ['iga', 'mg/dl', '95.00', 'IgA 95', 'Inmunoglobulina A (IGA)'],
  ['igg', 'mg/dl', '890.00', 'IgG 890', 'Inmunoglobulina G (IGG)'],
  ['igm', 'mg/dl', '52.30', 'IgM 52.3', 'Inmunoglobulina M (IGM)'],
  ['ige', 'UI/mL', '3.20', 'IgE 3.2', 'Inmunoglobulina E total (IGE)'],
  ['b2m', 'mg/l', '3.40', 'B2M 3.4', 'Beta 2 microglobulina'],
  ['inr', '', '1.08', 'INR 1.08', 'Índice Internacional Normalizado (INR)', 'INR'],
  ['tp', 'segundos', '14.2', 'TP 14.2s', 'Tiempo de Protrombina'],
  ['tppct', '%', '88', 'TP 88%', 'Tiempo protrombina (PT-TP)', '% TP'],
  ['ttpa', 'segundos', '31.0', 'TTPa 31s', 'Tiempo Tromboplastina Parcial Activado', 'TIEMPO DE TROMBOPLASTINA PARCIAL ACTIVADO'],
  ['ph', 'pH', '7.351', 'GSV: pH 7.35', 'pH'],
  ['po2', 'mm/Hg', '40.00', 'GSV: pO2 40', 'PO2'],
  ['pco2', 'mm/Hg', '54.00', 'GSV: pCO2 54', 'PCO2'],
  ['hco3', 'mmol/L', '27.10', 'GSV: HCO3 27.1', 'HCO3'],
  ['tco2', 'mmol/L', '28.40', 'GSV: TCO2 28.4', 'TCO2'],
  ['beb', 'mmol/L', '-4.50', 'GSV: BEB -4.5', 'BEB'],
  ['sbc', 'mmol/L', '25.00', 'GSV: SBC 25', 'SBC'],
  ['sato2', '%', '70.20', 'GSV: SatO2 70.2', '% Saturación O2'],
  ['vhccoi', 'COI', '0.052', 'VHC COI 0.052', 'ANTICUERPOS ANTI VIRUS HEPATITIS C (VHC) CUANTITATIVO'],
  ['hbsagcoi', 'COI', '0.410', 'HBsAg COI 0.41', 'ANTIGENO DE SUPERFICIE VIRUS HEPATITIS B (VHB) CUANTITATIVO'],
  ['qtf', 'UI/mL', '0.20', 'QTF-TB 0.2', 'QUANTIFERON TB'],
];

// Orina, cultivos y serología cualitativa se prueban en informes.test.js.
test('hay un caso por cada examen numérico del catálogo', () => {
  assert.deepEqual(CASOS.map((c) => c[0]).sort(), EXAMENES.filter((e) => e.unidad && !e.cualitativo).map((e) => e.id).sort());
});

for (const [id, unidad, valor, esperado, ...nombres] of CASOS) {
  test(`${id}: nombres, asteriscos, referencia, previo y valor faltante`, () => {
    for (const nombre of nombres) {
      for (const marca of ['', '* ', '* * ', '** ']) {
        const t = informe(`${nombre} ${marca}${valor} ${unidad} 900 - 999 777 Calculado`);
        assert.equal(salida(t, {}, solo(id)), esperado, nombre);
        const [f, ...otras] = extraer(t).peticiones[0].filas;
        assert.deepEqual([f.id, f.valor, f.previo, f.alterado, otras.length], [id, valor, '777', '↓', 0], nombre);
      }
      // Sin resultado: avisa y no toma la referencia ni el valor previo.
      const p = extraer(informe(`${nombre} ${unidad} 900 - 999 777 Calculado`)).peticiones[0];
      assert.deepEqual([p.filas, p.revisar], [[], [id]], `${nombre} sin valor`);
      // Coma decimal y signo.
      if (id !== 'beb') {
        const g = extraer(informe(`${nombre} <${valor.replace('.', ',')} ${unidad} 0 - 5 Calculado`)).peticiones[0].filas[0];
        assert.equal(g.valor, `<${valor}`, nombre);
      }
    }
  });
}

test('todos los exámenes juntos: ninguno se confunde con otro', () => {
  const filas = CASOS.map(([, u, v, , n]) => `${n} ${v} ${u} 1 - 2 3 Calculado *`).join(' ');
  const p = extraer(informe(filas)).peticiones[0];
  assert.deepEqual(p.filas.map((f) => [f.id, f.valor, f.previo]), CASOS.map(([id, , v]) => [id, v, '3']));
  assert.deepEqual([p.revisar, p.noReconocidos], [[], []]);
});
