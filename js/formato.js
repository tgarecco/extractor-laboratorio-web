// Convierte los datos extraídos en el texto para la ficha. Funciones puras.
import { EXAMENES } from './examenes.js';
import { valoresDistintos } from './extraer.js';

const quitarCeros = (v) => (v.includes('.') ? v.replace(/\.?0+$/, '') : v);

/** Redondea sobre el texto decimal, sin coma flotante. No toca "<0.04" ni convierte en 0 un valor que no lo es. */
export function redondear(valor, dec) {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(valor);
  if (!m || dec === null || (m[3] ?? '').length <= dec) return quitarCeros(valor);
  const [, signo, entero, frac] = m;
  let n = BigInt(entero + frac.slice(0, dec));
  if (frac[dec] >= '5') n += 1n;
  if (n === 0n) return quitarCeros(valor);
  const s = String(n).padStart(dec + 1, '0');
  return signo + quitarCeros(dec ? `${s.slice(0, -dec)}.${s.slice(-dec)}` : s);
}

/** "9.20" (10^3/uL) → "9200", o "9.200" con punto de miles. */
function enMiles(valor, conPunto) {
  const [, signo, entero, frac = ''] = /^(\D*)(\d+)(?:\.(\d+))?$/.exec(valor);
  const n = redondear(`${entero}${frac.padEnd(3, '0').slice(0, 3)}.${frac.slice(3) || '0'}`, 0).replace(/^0+(?=\d)/, '');
  return signo + (conPunto ? n.replace(/\B(?=(\d{3})+$)/g, '.') : n);
}

function mostrar(ex, filas, op) {
  const distintos = valoresDistintos(filas);
  const uno = (f) => {
    const v = ex.dec === 'miles' ? enMiles(f.valor, ex.id === 'pq' || op.puntoMiles) : op.redondear ? redondear(f.valor, ex.dec) : f.valor;
    return v + (ex.sufijo ?? '') + (op.flechas && f.alterado ? f.alterado : '');
  };
  return distintos.length > 1 ? `¿${distintos.map(uno).join(' o ')}?` : uno(distintos[0]);
}

function gruposDe(filas, op, seleccion) {
  const etiqueta = (t) => (op.mayusculas ? t.toUpperCase() : t) + (op.dosPuntos ? ':' : '');
  const con = (id) => EXAMENES.find((e) => e.id === id);
  const v = (id, fs = filas) => {
    const propias = seleccion[id] ? fs.filter((f) => f.id === id) : [];
    return propias.length ? mostrar(con(id), propias, op) : null;
  };
  const nombre = (ex) => ({ hb: op.etiquetaHb, leu: op.etiquetaLeucocitos })[ex.id] ?? ex.etiqueta;
  const simple = (ex, fs) => { const x = v(ex.id, fs); return x === null ? [] : [`${etiqueta(nombre(ex))} ${x}`]; };

  const salida = [];
  for (const grupo of new Set(EXAMENES.map((e) => e.grupo))) {
    const lista = EXAMENES.filter((e) => e.grupo === grupo);
    if (grupo === 'Gases') {
      for (const m of new Set(filas.filter((f) => con(f.id).grupo === grupo).map((f) => f.muestra))) {
        const partes = lista.flatMap((ex) => simple(ex, filas.filter((f) => f.muestra === m)));
        if (partes.length) salida.push((m ? `${m}: ` : '') + partes.join(', '));
      }
      continue;
    }
    if (grupo === 'Cultivos') {
      for (const ex of lista.filter((x) => seleccion[x.id])) {
        const propias = filas.filter((f) => f.id === ex.id);
        for (const valor of new Set(propias.map((f) => f.valor))) {
          const frascos = new Set(propias.filter((f) => f.valor === valor).map((f) => f.muestra)).size;
          salida.push(`${etiqueta(ex.etiqueta)} ${frascos > 1 ? `x${frascos} ` : ''}${valor}`);
        }
      }
      continue;
    }
    const partes = lista.flatMap((ex) => {
      if (ex.id === 'leu' && v('leu') && v('n')) return [`${simple(ex)[0]} (${etiqueta('N')} ${v('n')})`];
      if (ex.id === 'n' && v('leu')) return [];
      if (ex.id === 'tp' && v('tp') && v('tppct')) return [`${simple(ex)[0]} (${v('tppct')})`];
      if (ex.id === 'tppct' && v('tp')) return [];
      if (op.electrolitos !== 'separados' && ['na', 'k', 'cl'].includes(ex.id)) {
        const ids = ['na', 'k', 'cl'].filter((id) => seleccion[id]);
        if (ex.id !== ids[0] || ids.every((id) => v(id) === null)) return [];
        const titulo = op.electrolitos === 'ELP' && ids.length === 3 ? 'ELP' : ids.map((id) => con(id).etiqueta).join('/');
        return [`${etiqueta(titulo)} ${ids.map((id) => v(id) ?? '--').join('/')}`];
      }
      return simple(ex);
    });
    if (partes.length) salida.push((grupo === 'Orina completa' ? 'OC: ' : '') + partes.join(', '));
  }
  return salida;
}

export function formatear(peticiones, op, seleccion) {
  const lineas = peticiones.flatMap((p) => {
    const grupos = gruposDe(p.filas, op, seleccion);
    if (!grupos.length) return [];
    const repetida = peticiones.filter((q) => q.fecha === p.fecha).length > 1;
    const fecha = op.fecha && p.fecha ? [`${p.fecha.slice(0, 5)}${repetida && p.hora ? ` ${p.hora}` : ''}:`] : [];
    return [op.saltos ? [...fecha, ...grupos].join('\n') : [...fecha, grupos.join(', ')].join(' ')];
  });
  return lineas.join(op.saltos ? '\n\n' : '\n');
}

/** Exámenes seleccionados que no aparecen en ninguna petición (los ilegibles van en "revisar"). */
export function noEncontrados(peticiones, seleccion) {
  const vistos = new Set(peticiones.flatMap((p) => [...p.filas.map((f) => f.id), ...p.revisar]));
  return EXAMENES.filter((e) => seleccion[e.id] && !vistos.has(e.id)).map((e) => e.id);
}
