// Catálogo de exámenes. El orden de esta lista es el orden de salida.
// Para agregar uno, ver "Agregar un examen" en README.md.
//
// dec:     decimales al redondear; null = los que informó el laboratorio; 'miles' = valor × 1000
// unidad:  clave de UNIDADES (con "?" inicial, la unidad puede faltar). Si el número no va seguido de esa unidad, no se informa: se avisa.
// nombres: tal como vienen en el informe, incluidos sus errores. Mayúsculas y tildes no importan.

export const UNIDADES = {
  '%': '%',
  'mg/dl': 'mg\\s*/\\s*dl|mg\\s*%',
  'mg/l': 'mg/l',
  'g/dl': 'g/dl',
  'ng/ml': 'ng/ml',
  'pg/ml': 'pg/ml',
  'UI/ml': 'UI/ml',
  'COI': 'COI',
  'U/l': 'UI?/l',
  'mEq/L': 'mEq/l',
  'mmol/L': 'mmol/l',
  'mmHg': 'mm\\s*/?\\s*Hg',
  'fL': 'fl',
  'fL opcional': '?fl',
  'pg': 'pg',
  'miles/uL': '10\\s*[\\^e]\\s*3\\s*/\\s*[uµμ]l',
  'millones/uL': '10\\s*[\\^e]\\s*6\\s*/\\s*[uµμ]l',
  'segundos': 'segundos|seg|s',
  'mm/h': 'mm/hr?',
  'pH': '?pH',
  'ml/min': '?ml/min(?:\\s*/\\s*1[.,]73\\s*m\\S*)?',
  'ninguna': '?',
};

const e = (id, etiqueta, nombre, dec, unidad, nombres, extra) => ({ id, etiqueta, nombre, dec, unidad, nombres, ...extra });
const oculto = { oculto: true }; // desmarcado por defecto
const pct = { sufijo: '%' };
const orina = { orina: true }; // solo se busca en la sección de orina completa, con el rótulo en mayúsculas
const sinRef = { sinRef: true }; // el informe no trae referencia: un ">90" posterior es el valor previo

const GRUPOS = {
  Hemograma: [
    e('hb', 'Hb', 'Hemoglobina', 1, 'g/dl', ['Hemoglobina']),
    e('hcto', 'Hcto', 'Hematocrito', 1, '%', ['Hematocrito']),
    e('leu', 'Leu', 'Leucocitos', 'miles', 'miles/uL', ['Recuento de Leucocitos', 'Recuento Leucocitos']),
    e('n', 'N', 'Neutrófilos %', 0, '%', ['Neutrófilos %'], pct),
    e('pq', 'PQ', 'Plaquetas', 'miles', 'miles/uL', ['Recuento plaquetas', 'Recuento de plaquetas']),
    e('gr', 'GR', 'Eritrocitos', null, 'millones/uL', ['Recuento de eritrocitos'], oculto),
    e('vcm', 'VCM', 'Volumen corpuscular medio', 0, 'fL', ['VCM- Volumen cospuscular medio', 'VCM- Volumen corpuscular medio'], oculto),
    e('hcm', 'HCM', 'Hb corpuscular media', null, 'pg', ['HCM - Hb corpuscular media'], oculto),
    e('chcm', 'CHCM', 'Conc. Hb corpuscular media', 0, 'g/dl', ['CHCM - Conc. Hb corpuscular media'], oculto),
    e('rdw', 'RDW', 'RDW', 0, '%', ['RDW'], oculto),
    e('rdwsd', 'RDW-SD', 'RDW-SD', null, 'fL opcional', ['RDW-SD'], oculto),
    e('vpm', 'VPM', 'Volumen plaquetario medio', null, 'fL', ['Volumen plaquetario medio', 'MPV'], oculto),
    e('ret', 'Ret', 'Reticulocitos', 0, '%', ['Reticulocitos'], { ...pct, ...oculto }),
    e('l', 'L', 'Linfocitos %', 0, '%', ['Linfocitos %'], { ...pct, ...oculto }),
    e('mon', 'Mon', 'Monocitos %', null, '%', ['Monocitos %'], { ...pct, ...oculto }),
    e('eos', 'Eos', 'Eosinófilos %', null, '%', ['Eosinófilos %'], { ...pct, ...oculto }),
    e('bas', 'Bas', 'Basófilos %', null, '%', ['Basófilos %'], { ...pct, ...oculto }),
    e('ran', 'RAN', 'Neutrófilos, recuento', 'miles', 'miles/uL', ['Neutrófilos'], oculto),
    e('ral', 'RAL', 'Linfocitos, recuento', 'miles', 'miles/uL', ['Linfocitos'], oculto),
    e('monabs', 'Mon abs', 'Monocitos, recuento', 'miles', 'miles/uL', ['Monocitos'], oculto),
    e('eosabs', 'Eos abs', 'Eosinófilos, recuento', 'miles', 'miles/uL', ['Eosinófilos'], oculto),
    e('basabs', 'Bas abs', 'Basófilos, recuento', 'miles', 'miles/uL', ['Basófilos'], oculto),
  ],
  Inflamatorios: [
    e('pcr', 'PCR', 'Proteína C reactiva', null, 'mg/l', ['Proteína C reactiva (CRP)', 'Proteína C reactiva']),
    e('proca', 'Proca', 'Procalcitonina', null, 'ng/ml', ['Procalcitonina']),
    e('vhs', 'VHS', 'Velocidad de sedimentación', null, 'mm/h', ['VHS', 'Velocidad de Sedimentación', 'Velocidad eritrosedimentación (VHS)']),
  ],
  Renal: [
    e('crea', 'Crea', 'Creatinina', null, 'mg/dl', ['Creatinina']),
    e('bun', 'BUN', 'Nitrógeno ureico', 1, 'mg/dl', ['Nitrógeno ureico sangre (BUN)', 'Nitrógeno ureico (BUN)', 'Nitrógeno ureico'], sinRef),
    e('urea', 'Urea', 'Urea', 1, 'mg/dl', ['Urea']),
    e('vfg', 'VFG', 'Filtración glomerular', 0, 'ml/min', ['Velocidad de Filtración Glomerular (MDRD4)', 'VFG'], sinRef),
  ],
  Electrolitos: [
    e('na', 'Na', 'Sodio', 0, 'mEq/L', ['Sodio']),
    e('k', 'K', 'Potasio', 2, 'mEq/L', ['Potasio']),
    e('cl', 'Cl', 'Cloro', 0, 'mEq/L', ['Cloro']),
    e('ca', 'Ca', 'Calcio', null, 'mg/dl', ['Calcio']),
    e('p', 'P', 'Fósforo', null, 'mg/dl', ['Fósforo', 'Fósforo sérico']),
    e('mg', 'Mg', 'Magnesio', null, 'mg/dl', ['Magnesio']),
    e('aur', 'Á.Ur', 'Ácido úrico', null, 'mg/dl', ['Ácido úrico']),
  ],
  Hepático: [
    e('bt', 'BT', 'Bilirrubina total', null, 'mg/dl', ['Bilirrubina total']),
    e('bd', 'BD', 'Bilirrubina directa', null, 'mg/dl', ['Bilirrubina directa']),
    e('bi', 'BI', 'Bilirrubina indirecta', null, 'mg/dl', ['Bilirrubina indirecta']),
    e('got', 'GOT', 'GOT / ASAT', null, 'U/l', ['Aspartato amino transferasa (ASAT/GOT)', 'Transaminasa GOT/ASAT', 'GOT', 'ASAT']),
    e('gpt', 'GPT', 'GPT / ALAT', null, 'U/l', ['Alanina amino transferasa (ALAT/GPT)', 'Transaminasa GPT/ ALT', 'GPT', 'ALT']),
    e('fa', 'FA', 'Fosfatasa alcalina', null, 'U/l', ['Fosfatasa alcalina', 'Fosfatasas alcalinas']),
    e('ggt', 'GGT', 'Gamma glutamil transferasa', null, 'U/l', ['Gamma Glutamiltranspeptidasa', 'Gamaglutamil transferasa (GGT)', 'GGT']),
    e('ldh', 'LDH', 'Lactato deshidrogenasa', null, 'U/l', ['Lactato deshidrogenasa', 'Lactato deshidrogenasa (LDH)', 'LDH']),
  ],
  Pancreático: [
    e('amil', 'Amil', 'Amilasa', null, 'U/l', ['Amilasa']),
    e('lip', 'Lip', 'Lipasa', null, 'U/l', ['Lipasa']),
  ],
  'Nutricional y metabólico': [
    e('prot', 'Prot', 'Proteínas totales', null, 'g/dl', ['Proteínas totales', 'Proteínas']),
    e('alb', 'Alb', 'Albúmina', null, 'g/dl', ['Albúmina sangre', 'Albúmina']),
    e('prealb', 'PreAlb', 'Prealbúmina', null, 'mg/dl', ['Prealbúmina', 'Pre-albúmina']),
    e('glu', 'Glu', 'Glucosa', null, 'mg/dl', ['Glucosa']),
    e('colt', 'ColT', 'Colesterol total', null, 'mg/dl', ['Colesterol total']),
    e('ldl', 'LDL', 'Colesterol LDL', null, 'mg/dl', ['Colesterol LDL', 'LDL']),
    e('hdl', 'HDL', 'Colesterol HDL', null, 'mg/dl', ['Colesterol HDL', 'HDL']),
    e('tg', 'TG', 'Triglicéridos', null, 'mg/dl', ['Triglicéridos']),
    e('pth', 'PTH', 'Paratohormona', null, 'pg/ml', ['Paratohormona']),
  ],
  Inmunología: [
    e('iga', 'IgA', 'Inmunoglobulina A', null, 'mg/dl', ['Inmunoglobulina A (IGA)']),
    e('igg', 'IgG', 'Inmunoglobulina G', null, 'mg/dl', ['Inmunoglobulina G (IGG)']),
    e('igm', 'IgM', 'Inmunoglobulina M', null, 'mg/dl', ['Inmunoglobulina M (IGM)']),
    e('ige', 'IgE', 'Inmunoglobulina E total', null, 'UI/ml', ['Inmunoglobulina E total (IGE)']),
    e('b2m', 'B2M', 'Beta 2 microglobulina', null, 'mg/l', ['Beta 2 microglobulina']),
  ],
  Coagulación: [
    e('inr', 'INR', 'INR', null, 'ninguna', ['Índice Internacional Normalizado (INR)', 'INR']),
    e('tp', 'TP', 'Tiempo de protrombina, segundos', null, 'segundos', ['Tiempo de Protrombina'], { sufijo: 's' }),
    e('tppct', 'TP', 'Tiempo de protrombina, %', null, '%', ['Tiempo protrombina (PT-TP)', '% TP'], pct),
    e('ttpa', 'TTPa', 'Tromboplastina parcial activado', null, 'segundos',
      ['Tiempo Tromboplastina Parcial Activado', 'Tiempo de Tromboplastina Parcial Activado'], { sufijo: 's' }),
  ],
  Gases: [
    e('ph', 'pH', 'pH', 2, 'pH', ['pH']),
    e('po2', 'pO2', 'pO2', 1, 'mmHg', ['PO2']),
    e('pco2', 'pCO2', 'pCO2', 1, 'mmHg', ['PCO2']),
    e('hco3', 'HCO3', 'Bicarbonato', 1, 'mmol/L', ['HCO3']),
    e('tco2', 'TCO2', 'CO2 total', 1, 'mmol/L', ['TCO2']),
    e('beb', 'BEB', 'Exceso de base', 1, 'mmol/L', ['BEB']),
    e('sbc', 'SBC', 'Bicarbonato estándar', 1, 'mmol/L', ['SBC'], sinRef),
    e('sato2', 'SatO2', 'Saturación de O2', 1, '%', ['% Saturación O2']),
  ],
  Serología: [
    e('vhc', 'VHC', 'Anticuerpos anti hepatitis C', null, 'ninguna', ['Anticuerpos anti virus hepatitis C (VHC) cualitativo'], { cualitativo: true }),
    e('vhccoi', 'VHC COI', 'Anticuerpos anti hepatitis C, índice', null, 'COI', ['Anticuerpos anti virus hepatitis C (VHC) cuantitativo'], oculto),
    e('hbsag', 'HBsAg', 'Antígeno de superficie hepatitis B', null, 'ninguna', ['Antígeno de superficie virus hepatitis B (VHB)'], { cualitativo: true }),
    e('hbsagcoi', 'HBsAg COI', 'Antígeno de superficie hepatitis B, índice', null, 'COI', ['Antígeno de superficie virus hepatitis B (VHB) cuantitativo'], oculto),
    e('qtf', 'QTF-TB', 'QuantiFERON TB', null, 'UI/ml', ['Quantiferon TB']),
  ],
  'Orina completa': [
    e('ocolor', 'Color', 'Color en orina', null, null, ['COLOR'], { ...orina, ...oculto, conRef: true }),
    e('oasp', 'Aspecto', 'Aspecto en orina', null, null, ['ASPECTO'], { ...orina, conRef: true }),
    e('odu', 'DU', 'Densidad urinaria', null, null, ['GRAVEDAD ESPECIFICA'], orina),
    e('oph', 'pH', 'pH urinario', null, null, ['PH'], orina),
    e('oleu', 'Leu', 'Leucocitos en orina, tira', null, null, ['LEUCOCITOS'], orina),
    e('onit', 'Nitritos', 'Nitritos en orina', null, null, ['NITRITOS'], { ...orina, conRef: true }),
    e('oprot', 'Prot', 'Proteínas en orina', null, null, ['PROTEINAS'], orina),
    e('oglu', 'Glu', 'Glucosa en orina', null, null, ['GLUCOSA'], orina),
    e('ocet', 'Cetonas', 'Cetonas en orina', null, null, ['CETONAS'], orina),
    e('ouro', 'Urobilinógeno', 'Urobilinógeno en orina', null, null, ['UROBILINOGENO'], { ...orina, ...oculto }),
    e('obili', 'Bili', 'Bilirrubina en orina', null, null, ['BILIRRUBINA'], { ...orina, ...oculto }),
    e('ohb', 'Hb', 'Hemoglobina en orina', null, null, ['HEMOGLOBINA'], orina),
    e('oleuc', 'Leu/campo', 'Leucocitos por campo en orina', null, null, ['LEUCOCITOS (WBC)'], orina),
    e('oplacas', 'Placas pus', 'Placas de pus en orina', null, null, ['PLACAS PUS'], orina),
    e('ogr', 'GR/campo', 'Eritrocitos por campo en orina', null, null, ['ERITROCITOS (RBC)'], orina),
    e('obact', 'Bacterias', 'Bacterias en orina', null, null, ['BACTERIAS'], orina),
    e('oepi', 'Cél. epiteliales', 'Células epiteliales en orina', null, null, ['CELULAS EPITELIALES'], { ...orina, ...oculto }),
    e('ocil', 'Cilindros hialinos', 'Cilindros hialinos en orina', null, null, ['CILINDROS HIALINOS'], orina),
    e('omucus', 'Mucus', 'Mucus en orina', null, null, ['MUCUS'], { ...orina, ...oculto }),
    e('ocrist', 'Cristales', 'Cristales en orina', null, null, ['CRISTALES'], orina),
  ],
  Cultivos: [ // solo negativos; ver leerCultivo en extraer.js
    e('urocultivo', 'Urocultivo', 'Urocultivo', null, null, []),
    e('hemocultivo', 'Hemocultivo', 'Hemocultivo', null, null, []),
  ],
};

export const EXAMENES = Object.entries(GRUPOS).flatMap(([grupo, lista]) => lista.map((x) => ({ grupo, ...x })));
