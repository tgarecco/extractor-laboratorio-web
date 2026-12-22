// Convierte el texto del informe en datos. Funciones puras: sin DOM, sin red y sin almacenamiento.
import { EXAMENES, UNIDADES } from './examenes.js';

const sinTildes = (s) => s.normalize('NFD').replace(/\p{M}/gu, '');
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const patron = (nombre) => escapar(sinTildes(nombre)).replace(/\s*-\s*/g, '\\s*-?\\s*').replace(/ /g, '\\s*');

// Del nombre más largo al más corto, para no confundir RDW con RDW-SD ni Neutrófilos con Neutrófilos %.
const NOMBRES = EXAMENES.flatMap((ex) => ex.nombres.map((n) => ({ ex, n }))).sort((a, b) => b.n.length - a.n.length);
const RE_NOMBRE = new RegExp(`(?<![\\p{L}\\p{N}/-])(?:${NOMBRES.map(({ n }) => `(${patron(n)})`).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const RE_UNIDAD = Object.fromEntries(Object.entries(UNIDADES).map(([k, u]) => [k, new RegExp(`(?:(?:${u.replace(/^\?/, '')})(?![\\p{L}\\p{N}^/]))${u.startsWith('?') ? '?' : ''}`, 'iuy')]));

const NUM = '\\d+(?:[.,]\\d+)?';
// Marcas (* o h/i del formato antiguo), signo y número. Se rechaza si es el inicio de un rango "a - b".
const RE_VALOR = new RegExp(`\\s*:?\\s*(?<marcas>(?:(?:\\*|[hi](?=[\\s*\\d]))\\s*)*)(?<signo>[<>≤≥]=?)?\\s*(?<num>-?${NUM})(?![.,]?\\d)(?!\\s*-\\s*-?\\d)\\s*`, 'iuy');
const RE_RANGO = new RegExp(`^\\s*(-?${NUM})\\s*-\\s*(-?${NUM})(?![.,]?\\d)`);
const RE_LIMITE = new RegExp(`^\\s*([<>≤≥])=?\\s*(${NUM})(?![.,]?\\d)`);
const RE_PREVIO = new RegExp(`^\\s*([<>≤≥]?)=?\\s*(-?${NUM})(?=\\s|$)`);

// Palabras que convierten "creatinina" en otro examen.
const OTRO_ANTES = /(?:\borina|urinari[oa]s?|clearance|depuracion|relacion|indice|razon|cociente|excrecion|fraccion(?:al)?|\bno)\s*(?:de|del|en)?\s*$/i;
const OTRO_DESPUES = /^\s*\(?(?:(?:en|de)\s+)?(?:orina|urinari|glicosilad|glicad|a1c|ionic|corregid)/i;
const ORINA_TRAS_UNIDAD = /^\s*(?:\(\s*(?:en\s+)?|en\s+)orina/i;

const METODOS = new RegExp('^[\\s*]*(?:' + ['Ureasa/ GlutámicoDH/ Cinético', 'Jaffé cinético', 'Calculado', 'Potenciometría indirecta', 'Inmunoturbidimetría',
  'Citometría de flujo fluorescente', 'Colorimétrico', 'Impedancia', 'I.F.CC con piridoxal fosfato (tampón TRIS)', 'DPD', 'ECLIA',
  'Electrodo ion selectivo', 'Coagulométrico', '4- Aminoantipirina'].map(patron).join('|') + ')[\\s*]*', 'i');
// shortcut: una fila desconocida se detecta por un número suelto o un resultado cualitativo; ampliar cuando haya informes reales de otras secciones.
const RE_NUMERO_SUELTO = new RegExp(`[\\s*][<>]?-?${NUM}(?=\\s|$)`);
const RE_CUALITATIVO = /\b(?:positiv[oa]|negativ[oa]|reactiv[oa]|indeterminad[oa]|detectad[oa]|trazas)\b/i;
function pareceFila(s) {
  const letra = s.search(/\p{L}/u);
  return letra >= 0 && (RE_NUMERO_SUELTO.test(s.slice(letra)) || RE_CUALITATIVO.test(s));
}

const punto = (n) => n.replace(',', '.');

function comparar(valor, min, max, marcado) {
  const signo = /^[<>]/.exec(valor)?.[0];
  const n = parseFloat(valor.replace(/^[<>≤≥]=?/, ''));
  const alto = max !== null && signo !== '<' && (signo === '>' ? n >= max : n > max);
  const bajo = min !== null && signo !== '>' && (signo === '<' ? n <= min : n < min);
  return alto ? '↑' : bajo ? '↓' : marcado ? '*' : null;
}

/** Lee las filas de una sección de sangre. `texto` y `plano` (sin tildes) tienen las mismas posiciones. */
function leerFilas(texto, plano, muestra) {
  const hallados = [];
  const dudosos = new Set();
  for (const m of plano.matchAll(RE_NOMBRE)) {
    const ex = NOMBRES[m.slice(1).findIndex((g) => g !== undefined)].ex;
    const fin = m.index + m[0].length;
    if (OTRO_ANTES.test(plano.slice(Math.max(0, m.index - 30), m.index)) || OTRO_DESPUES.test(plano.slice(fin))) continue;
    RE_VALOR.lastIndex = fin;
    const v = RE_VALOR.exec(plano);
    const unidad = RE_UNIDAD[ex.unidad];
    unidad.lastIndex = RE_VALOR.lastIndex;
    if (!v || !unidad.test(plano)) { dudosos.add(ex.id); continue; }
    if (ORINA_TRAS_UNIDAD.test(plano.slice(unidad.lastIndex))) continue;
    hallados.push({ ex, v: v.groups, ini: m.index, fin: unidad.lastIndex });
  }

  const resto = [];
  const revisarResto = (ini, fin) => {
    const cola = plano.slice(ini, fin);
    const corte = METODOS.exec(cola)?.[0].length ?? 0;
    if (!pareceFila(cola.slice(corte))) return false;
    resto.push(texto.slice(ini + corte, fin).trim());
    return true;
  };
  if (hallados.length) revisarResto(0, hallados[0].ini);
  else revisarResto(0, plano.length);

  const filas = hallados.map(({ ex, v, fin }, i) => {
    const hasta = hallados[i + 1]?.ini ?? plano.length;
    let pos = fin;
    const tomar = (re) => {
      const r = re.exec(plano.slice(pos, hasta));
      if (r) pos += r[0].length;
      return r;
    };
    let min = null, max = null, ref = null;
    const rango = tomar(RE_RANGO);
    const limite = !rango && !ex.sinRef && tomar(RE_LIMITE);
    if (rango) { [min, max] = [rango[1], rango[2]].map((n) => parseFloat(punto(n))); ref = rango[0].trim(); }
    if (limite) { if ('<≤'.includes(limite[1])) max = parseFloat(punto(limite[2])); else min = parseFloat(punto(limite[2])); ref = limite[0].trim(); }
    const previo = tomar(RE_PREVIO);
    const hayOtraFila = revisarResto(pos, hasta);
    const marcado = v.marcas.includes('*') || (!hayOtraFila && /\*\s*$/.test(plano.slice(pos, hasta)));
    const valor = (v.signo ?? '') + punto(v.num);
    return { id: ex.id, valor, previo: previo ? previo[1] + punto(previo[2]) : null, ref, alterado: comparar(valor, min, max, marcado), muestra };
  });
  return { filas, dudosos: [...dudosos].filter((id) => !filas.some((f) => f.id === id)), resto };
}

const RE_SECCION = /\bESTUDIOS? (?=[A-Z])|\bMUESTRA PRIMARIA\s*:/g;
const RE_FIN = /Responsable\s*:|INFORME DE RESULTADOS/i;
const COLUMNA = '(?:VALOR PREVIO|METODO|INTERVALO DE REFERENCIA|UNIDADES DE MEDIDA|RESULTADO)\\s*';
const RE_COLUMNAS = new RegExp(`(?:${COLUMNA})+`);
const RE_ORINA = /\b(?:ORINA COMPLETA|EXAMEN(?:ES)? DE ORINA|(?:BIO)?QUIMICA (?:EN |DE )?ORINA|SEDIMENTO URINARIO|UROANALISIS|MUESTRA\s*:?\s*ORINA)\b/i;

function leerPeticion(texto) {
  const plano = sinTildes(texto);
  const p = { ...leerFecha(plano), filas: [], revisar: [], noReconocidos: [], conSecciones: false };
  const dudosos = new Set();
  const agregar = (r) => { p.filas.push(...r.filas); r.dudosos.forEach((id) => dudosos.add(id)); return r.resto; };

  const marcas = [...plano.matchAll(RE_SECCION)];
  if (!marcas.length) {
    // Texto sin las secciones del HIS (formato de la extensión original).
    const orina = plano.search(RE_ORINA);
    const fin = orina < 0 ? plano.length : orina;
    agregar(leerFilas(texto.slice(0, fin), plano.slice(0, fin), ''));
    if (orina >= 0) p.noReconocidos.push(texto.slice(orina).split(RE_FIN)[0].trim());
  } else {
    p.conSecciones = true;
    const fuera = [plano.slice(0, marcas[0].index)];
    let titulo = '';
    marcas.forEach((m, i) => {
      const tramo = plano.slice(m.index, marcas[i + 1]?.index);
      const corte = tramo.search(RE_FIN);
      const largo = corte < 0 ? tramo.length : corte;
      if (corte >= 0) fuera.push(tramo.slice(corte));
      const cuerpo = tramo.slice(0, largo);
      const original = texto.slice(m.index, m.index + largo).trim();
      if (m[0].startsWith('ESTUDIO')) {
        titulo = original;
        if (/^MUESTRA/.test(marcas[i + 1]?.[0] ?? '')) return; // los resultados vienen después de "MUESTRA PRIMARIA:"
      }
      const muestra = /^MUESTRA PRIMARIA\s*:\s*(.*?)\s*(?=EQUIPO\s*:|$)/i.exec(cuerpo)?.[1] ?? '';
      const col = RE_COLUMNAS.exec(cuerpo);
      const ini = col ? col.index + col[0].length : 0;
      const encabezado = sinTildes(titulo);
      const esSangre = /SANGRE|SUERO|PLASMA/i.test(muestra) || (!muestra && /QUIMICOS|HEMATOLOGICOS|GASES|COAGULACION/.test(encabezado));
      if (!esSangre || /ORINA|LIQUIDO/.test(encabezado)) {
        p.noReconocidos.push(`${titulo} (${muestra || 'muestra no indicada'}): ${original.slice(ini).trim()}`);
        return;
      }
      const tipo = /ARTERIAL/i.test(muestra + encabezado) ? 'GSA' : /VENOS/i.test(muestra + encabezado) ? 'GSV' : '';
      const base = m.index + ini;
      p.noReconocidos.push(...agregar(leerFilas(texto.slice(base, m.index + largo), cuerpo.slice(ini), tipo)));
    });
    // Un resultado fuera de toda sección no se puede atribuir a una muestra: solo se avisa.
    for (const f of fuera) leerFilas(f, f, '').filas.forEach((x) => dudosos.add(x.id));
  }
  p.revisar = [...dudosos].filter((id) => !p.filas.some((f) => f.id === id));
  return p;
}

const D = '(\\d{2}[/-]\\d{2}[/-]\\d{4})', T = '(\\d{2}:\\d{2})(?::\\d{2})?';
const RE_VARIANTE_B = new RegExp(`(?::\\s*){3,}\\d+\\s+${D}\\s+${T}\\s+${D}\\s+${T}\\s+${D}\\s+${T}\\s+Edad`, 'gi');
const RE_VARIANTE_A = new RegExp(`${T}\\s+${T}\\s+${D}\\s+${D}\\s+${D}\\s+${D}\\s+${T}\\s+Edad`, 'i');
const RE_TOMA = new RegExp(`\\bT(?:oma)?\\.?\\s*(?:de\\s+)?muestra\\s*:\\s*${D}(?:\\s+${T})?`, 'gi');
const RE_RECEPCION = new RegExp(`\\b(?:recepcion\\s+(?:de\\s+)?muestra\\s*:|Fecha)\\s*${D}`, 'i');

export const orden = (fecha, hora = '') => fecha.split('/').reverse().join('') + (hora ?? '');

/** Fecha de toma de muestra. Nunca "la primera fecha del texto", que es la de nacimiento. */
function leerFecha(plano) {
  const par = (f, h) => ({ fecha: f.replaceAll('-', '/'), hora: h ?? null });
  const menor = (l) => l.sort((a, b) => orden(a.fecha, a.hora).localeCompare(orden(b.fecha, b.hora)))[0];
  // La toma antecede a la recepción y a la impresión: es la más antigua de las tres.
  let tomas = [...plano.matchAll(RE_VARIANTE_B)].map((m) => menor([par(m[1], m[2]), par(m[3], m[4]), par(m[5], m[6])]));
  if (!tomas.length) {
    const a = RE_VARIANTE_A.exec(plano); // recepción, toma, nacimiento, tres fechas, impresión
    if (a) tomas = [{ ...menor([a[4], a[5], a[6]].map((f) => par(f))), hora: a[2] }];
  }
  if (!tomas.length) tomas = [...plano.matchAll(RE_TOMA)].map((m) => par(m[1], m[2]));
  const fechas = [...new Set(tomas.map((t) => t.fecha))];
  if (tomas.length) return { ...menor(tomas), avisoFecha: fechas.length > 1 ? `hay varias fechas de toma en la misma petición (${fechas.join(', ')}); se usó la más antigua` : null };
  const r = RE_RECEPCION.exec(plano);
  if (r) return { ...par(r[1]), avisoFecha: 'no se encontró la fecha de toma de muestra; se usó la de recepción o informe' };
  return { fecha: null, hora: null, avisoFecha: 'no se encontró la fecha de toma de muestra' };
}

const sinCeros = (v) => (v.includes('.') ? v.replace(/\.?0+$/, '') : v);

/** Valores distintos de un examen; más de uno significa que el informe se contradice. */
export function valoresDistintos(filas) {
  return [...new Map(filas.map((f) => [sinCeros(f.valor), f])).values()];
}

export function extraer(entrada) {
  // NFC primero: así quitar tildes conserva el largo y las posiciones coinciden.
  const texto = entrada.normalize('NFC').replace(/\p{M}/gu, '').replace(/\s+/g, ' ');
  const bloques = new Map();
  for (const parte of texto.split(/(?=N[º°o]?\.?\s*Petici[oó]n\s*:\s*\d)/i)) {
    const numero = /^N[º°o]?\.?\s*Petici[oó]n\s*:\s*(\d+)/i.exec(parte)?.[1] ?? '';
    bloques.set(numero, `${bloques.get(numero) ?? ''} ${parte}`);
  }
  const peticiones = [...bloques.values()].map(leerPeticion)
    .filter((p) => p.filas.length || p.revisar.length || p.noReconocidos.length)
    .sort((a, b) => (a.fecha ? orden(a.fecha, a.hora) : '9').localeCompare(b.fecha ? orden(b.fecha, b.hora) : '9'));

  const avisos = [];
  const runs = new Set([...texto.matchAll(/\b\d{1,2}\.?\d{3}\.?\d{3}-[\dk]\b/gi)].map((m) => m[0].replaceAll('.', '').toLowerCase()));
  if (peticiones.length && runs.size > 1) avisos.push('El texto tiene más de un RUN: puede haber resultados de pacientes distintos.');
  for (const p of peticiones) {
    const donde = p.fecha ? `Petición del ${p.fecha}: ` : 'Petición sin fecha: ';
    if (p.avisoFecha) avisos.push(`${donde}${p.avisoFecha}.`);
    if (!p.conSecciones) avisos.push(`${donde}el texto no tiene las secciones del informe del HIS; los exámenes desconocidos no se pueden listar.`);
    for (const ex of EXAMENES) {
      for (const muestra of ex.grupo === 'Gases' ? ['GSA', 'GSV', ''] : [null]) {
        const v = valoresDistintos(p.filas.filter((f) => f.id === ex.id && (muestra === null || f.muestra === muestra)));
        if (v.length > 1) avisos.push(`${donde}${ex.etiqueta} aparece más de una vez con valores distintos (${v.map((f) => f.valor).join(', ')}).`);
      }
    }
  }
  return { peticiones: peticiones.map(({ avisoFecha, conSecciones, ...p }) => p), avisos };
}
