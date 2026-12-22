// Interfaz. El texto pegado y el resultado viven solo en las dos áreas de texto: nunca se guardan ni se registran.
import { EXAMENES } from './examenes.js';
import { extraer } from './extraer.js';
import { formatear, noEncontrados } from './formato.js';
import { cargar, guardar, seleccionPorDefecto } from './preferencias.js';

const $ = (id) => document.getElementById(id);
const entrada = $('entrada'), salida = $('salida');
const porId = Object.fromEntries(EXAMENES.map((e) => [e.id, e]));

// Leer window.localStorage puede lanzar un error si el navegador lo bloquea.
const almacen = { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) };
const prefs = cargar(almacen);
let editado = false;

const decir = (t) => { $('estado').textContent = t; };
function nodo(etiqueta, texto = '', props = {}) {
  const n = Object.assign(document.createElement(etiqueta), props);
  if (texto) n.textContent = texto;
  return n;
}

function pintarResultado(peticiones, avisos) {
  const lista = [...avisos];
  for (const p of peticiones) {
    if (p.revisar.length) lista.push(`${p.fecha ?? 'Sin fecha'}. Revisar: ${p.revisar.map((id) => porId[id].nombre).join(', ')}. Aparece en el informe, pero no se pudo leer el valor.`);
  }
  $('avisos').replaceChildren(...lista.map((t) => nodo('li', t)));
  $('avisos').hidden = !lista.length;

  const raros = peticiones.flatMap((p) => p.noReconocidos.map((t) => ({ t, fecha: p.fecha })));
  $('lista-no-reconocidos').replaceChildren(...raros.map(({ t, fecha }) => {
    const li = nodo('li');
    const boton = nodo('button', 'Agregar al resultado', { type: 'button' });
    boton.addEventListener('click', () => {
      salida.value += (salida.value ? '\n' : '') + t;
      editado = true;
      decir('Texto agregado al final del resultado.');
    });
    li.append(nodo('span', fecha ? `${fecha}. ${t}` : t), boton);
    return li;
  }));
  $('no-reconocidos').hidden = !raros.length;

  $('tablas').replaceChildren(...peticiones.filter((p) => p.filas.length).map((p) => {
    const tabla = nodo('table');
    const cabeza = nodo('tr');
    cabeza.append(...['Examen', 'Informado', 'Referencia'].map((t) => nodo('th', t, { scope: 'col' })));
    const thead = nodo('thead'), tbody = nodo('tbody');
    thead.append(cabeza);
    tbody.append(...p.filas.map((f) => {
      const tr = nodo('tr', '', { className: f.alterado ? 'alterado' : '' });
      tr.append(nodo('th', porId[f.id].nombre, { scope: 'row' }), nodo('td', `${f.valor} ${f.alterado ?? ''}`), nodo('td', f.ref ?? ''));
      return tr;
    }));
    tabla.append(nodo('caption', [p.fecha ?? 'Sin fecha', p.hora].filter(Boolean).join(' ')), thead, tbody);
    return tabla;
  }));
  $('leidos').hidden = !peticiones.some((p) => p.filas.length);

  const faltan = peticiones.length ? noEncontrados(peticiones, prefs.seleccion) : [];
  $('faltantes').hidden = !faltan.length;
  $('faltantes').querySelector('summary').textContent = `Seleccionados que no están en el informe (${faltan.length})`;
  $('faltantes').querySelector('p').textContent = faltan.map((id) => porId[id].nombre).join(', ');
}

function limpiarResultado() {
  salida.value = '';
  editado = false;
  pintarResultado([], []);
}

function procesar() {
  if (!entrada.value.trim()) { limpiarResultado(); decir('Pega primero el texto del informe.'); return; }
  const { peticiones, avisos } = extraer(entrada.value);
  salida.value = formatear(peticiones, prefs.opciones, prefs.seleccion);
  editado = false;
  pintarResultado(peticiones, avisos);
  const n = peticiones.length;
  if (!n) decir('No se encontraron exámenes en el texto. Copia el informe completo desde el HIS.');
  else if (!salida.value) decir('Ningún examen seleccionado se pudo leer en este informe.');
  else decir(n === 1 ? 'Listo: 1 petición leída.' : `Listo: ${n} peticiones leídas, de la más antigua a la más reciente.`);
}

/** Tras cambiar opciones o casillas: no pisa lo que la persona editó a mano. */
function reprocesar() {
  if (!entrada.value.trim()) return;
  if (editado) decir('Editaste el resultado. Pulsa «Extraer» para rehacerlo con los cambios.');
  else procesar();
}

// --- Entrada y salida ---
entrada.addEventListener('input', () => {
  // Con otro texto, el resultado anterior ya no vale: podría ser de otro paciente.
  if (prefs.opciones.automatico && entrada.value.trim()) procesar();
  else { limpiarResultado(); decir(entrada.value.trim() ? 'Pulsa «Extraer» para leer el informe.' : ''); }
});
salida.addEventListener('input', () => { editado = true; });
$('extraer').addEventListener('click', procesar);

$('pegar').addEventListener('click', async () => {
  let texto;
  try { texto = await navigator.clipboard.readText(); } catch {
    entrada.focus();
    entrada.select();
    decir('El navegador no permitió leer el portapapeles. Pega el informe con Ctrl+V.');
    return;
  }
  if (!texto.trim()) { decir('El portapapeles está vacío. Copia el informe e inténtalo de nuevo.'); return; }
  entrada.value = texto;
  procesar();
});

$('copiar').addEventListener('click', async () => {
  if (!salida.value) { decir('Todavía no hay un resultado para copiar.'); return; }
  const texto = prefs.opciones.u2028 ? salida.value.replaceAll('\n', '\u2028') : salida.value;
  try {
    await navigator.clipboard.writeText(texto);
    decir('Resultado copiado.');
  } catch {
    salida.focus();
    salida.select();
    decir('El navegador no permitió copiar. El resultado quedó seleccionado: pulsa Ctrl+C.');
  }
});

$('borrar').addEventListener('click', () => {
  entrada.value = '';
  limpiarResultado();
  entrada.focus();
  decir('Se borraron el informe y el resultado.');
});

// --- Casillas ---
const casillas = {};
const grupos = [...new Set(EXAMENES.map((e) => e.grupo))].map((grupo) => {
  const lista = EXAMENES.filter((e) => e.grupo === grupo);
  const caja = nodo('fieldset');
  caja.dataset.grupo = grupo;
  const maestra = nodo('input', '', { type: 'checkbox', autocomplete: 'off' });
  const rotulo = nodo('label');
  rotulo.append(maestra, nodo('span', 'Seleccionar todo'));
  maestra.addEventListener('change', () => { for (const e of lista) prefs.seleccion[e.id] = maestra.checked; cambioSeleccion(); });
  caja.append(nodo('legend', grupo), rotulo);
  for (const e of lista) {
    const c = casillas[e.id] = nodo('input', '', { type: 'checkbox', autocomplete: 'off' });
    c.dataset.examen = e.id;
    c.addEventListener('change', () => { prefs.seleccion[e.id] = c.checked; cambioSeleccion(); });
    const l = nodo('label');
    l.append(c, nodo('span', e.etiqueta));
    if (e.nombre !== e.etiqueta) l.append(nodo('small', e.nombre));
    caja.append(l);
  }
  return { caja, maestra, lista };
});
$('grupos').append(...grupos.map((g) => g.caja));

function pintarCasillas() {
  for (const [id, c] of Object.entries(casillas)) c.checked = prefs.seleccion[id];
  for (const { maestra, lista } of grupos) {
    const n = lista.filter((e) => prefs.seleccion[e.id]).length;
    maestra.checked = n === lista.length;
    maestra.indeterminate = n > 0 && n < lista.length;
  }
}
function cambioSeleccion() {
  pintarCasillas();
  guardar(almacen, prefs);
  if (prefs.opciones.automatico) reprocesar();
}
const marcar = (valor) => () => { for (const e of EXAMENES) prefs.seleccion[e.id] = valor; cambioSeleccion(); };
$('todos').addEventListener('click', marcar(true));
$('ninguno').addEventListener('click', marcar(false));
$('restablecer').addEventListener('click', () => { Object.assign(prefs.seleccion, seleccionPorDefecto()); cambioSeleccion(); });

// --- Formato ---
for (const control of document.querySelectorAll('[data-opcion]')) {
  const clave = control.dataset.opcion;
  const campo = control.type === 'checkbox' ? 'checked' : 'value';
  control[campo] = prefs.opciones[clave];
  control.addEventListener('change', () => {
    prefs.opciones[clave] = control[campo];
    guardar(almacen, prefs);
    if (clave !== 'u2028') reprocesar();
  });
}

pintarCasillas();
