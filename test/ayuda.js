// Todos los datos de los tests son ficticios.
import { readFileSync } from 'node:fs';
import { extraer } from '../js/extraer.js';
import { formatear } from '../js/formato.js';
import { OPCIONES, seleccionPorDefecto } from '../js/preferencias.js';
import { EXAMENES } from '../js/examenes.js';

export const ejemplo = readFileSync(new URL('./ejemplo-ficticio.txt', import.meta.url), 'utf8');

export const seccion = (filas, { titulo = 'ESTUDIOS QUIMICOS', muestra = 'SANGRE VENOSA' } = {}) =>
  `${titulo} MUESTRA PRIMARIA: ${muestra} EQUIPO: COBAS PRO VALOR PREVIO METODO INTERVALO DE REFERENCIA UNIDADES DE MEDIDA RESULTADO ${filas} Responsable: TM. PROFESIONAL FICTICIO 10/03/2026 09:25:00`;

export const peticion = (cuerpo, { numero = 1, toma = '10/03/2026 08:00:00', recepcion = toma, run = '11111111-1' } = {}) =>
  `Nº Petición: ${numero} 76 0001: SERVICIO ${run} Nº Petición: Fecha impresión de informe : : : : : : ${numero} ${toma} ${recepcion} ${recepcion} Edad: ${toma} UTM ${cuerpo}`;

export const informe = (filas, o) => peticion(seccion(filas, o), o);

export const solo = (...ids) => Object.fromEntries(EXAMENES.map((e) => [e.id, ids.includes(e.id)]));
export const todo = Object.fromEntries(EXAMENES.map((e) => [e.id, true]));

export function salida(texto, opciones = {}, seleccion = todo) {
  return formatear(extraer(texto).peticiones, { ...OPCIONES, fecha: false, ...opciones }, seleccion);
}
export { extraer, formatear, OPCIONES, seleccionPorDefecto, EXAMENES };
