// Lo único que se guarda en el navegador: opciones de formato y casillas. Nunca texto ni resultados.
import { EXAMENES } from './examenes.js';

const CLAVE = 'extractor-preferencias';

export const OPCIONES = {
  etiquetaHb: 'Hb', etiquetaLeucocitos: 'Leu', electrolitos: 'separados',
  redondear: true, fecha: true, dosPuntos: false, mayusculas: false, saltos: false,
  puntoMiles: false, flechas: false, u2028: false, automatico: true,
};
export const ALTERNATIVAS = {
  etiquetaHb: ['Hb', 'Hg'], etiquetaLeucocitos: ['Leu', 'GB', 'Leuco'], electrolitos: ['separados', 'ELP', 'Na/K/Cl'],
};

export const seleccionPorDefecto = () => Object.fromEntries(EXAMENES.map((e) => [e.id, !e.oculto]));

// Solo acepta claves conocidas y valores válidos; lo demás queda por defecto.
const mezclar = (base, guardado) => Object.fromEntries(Object.entries(base).map(([k, v]) => {
  const g = guardado?.[k];
  const valido = ALTERNATIVAS[k] ? ALTERNATIVAS[k].includes(g) : typeof g === 'boolean';
  return [k, valido ? g : v];
}));

export function cargar(almacen) {
  let g = null;
  try { g = JSON.parse(almacen.getItem(CLAVE)); } catch { /* dañado o bloqueado: valores por defecto */ }
  return { opciones: mezclar(OPCIONES, g?.opciones), seleccion: mezclar(seleccionPorDefecto(), g?.seleccion) };
}

export function guardar(almacen, { opciones, seleccion }) {
  try { almacen.setItem(CLAVE, JSON.stringify({ opciones, seleccion })); } catch { /* sin almacenamiento la página funciona igual */ }
}
