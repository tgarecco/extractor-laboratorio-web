# Extractor de laboratorio (web)

Convierte el texto de un informe de laboratorio copiado del HIS en un resumen para la ficha clínica. Funciona en el navegador, sin instalar nada.

> Herramienta de apoyo. Verifica los valores con el informe original.

```text
08/03: Proca 0.9, Crea 2.3, BT 0.7, GOT 41, INR 1.08, TP 14.2s (88%), TTPa 31s, GSV: pH 7.35, pCO2 54, HCO3 27.1, BEB 1.9
10/03: Hb 12.6, Leu 9200 (N 81%), PQ 250.000, PCR 48, Crea 1.15, BUN 22.4, Urea 47.9, VFG 48, Na 138, K 3.1, Cl 101
```

(Datos ficticios.)

## Uso

1. Copia el informe completo en el HIS.
2. Pulsa **Pegar y extraer**, o pega en el área de texto con Ctrl+V.
3. Lee los avisos, compara con «Valores leídos» y edita el resultado si hace falta.
4. Pulsa **Copiar resultado**.

Cada petición sale en una línea, de la más antigua a la más reciente, con su fecha de **toma de muestra**.

| Mensaje | Significado |
|---|---|
| Revisar: … | El examen está en el informe, pero su valor o su unidad no se pudo leer. No se informa. |
| `K ¿3.1 o 6?` | El examen aparece con valores distintos en la misma petición. Elige tú. |
| No reconocidos | Texto original de filas o secciones sin clasificar: otros líquidos, química en orina, cultivos que no son claramente negativos, muestras rechazadas. |
| Seleccionados que no están en el informe | Lista informativa. No se escriben en el resultado. |

Con «Redondear» se aplican los decimales de `js/examenes.js`; sin marcar, sale el valor exacto del informe. Leucocitos y plaquetas siempre se pasan de miles a unidades. La coma decimal se escribe como punto.

Lee los dos formatos del informe: el actual y el antiguo (mayúsculas, `h`/`i` para alto y bajo). Además de sangre y gases, resume:

- **Orina completa** del formato antiguo, con el prefijo `OC:`.
- **Serología**: VHC, HBsAg y QuantiFERON.
- **Cultivos negativos**: `Hemocultivo x4 negativo a los 5 días`. Si un cultivo dice cualquier otra cosa, no se resume: sale en «Revisar» y su texto completo en «No reconocidos».

Si el informe no trae la fecha de toma de muestra, usa la de recepción o la de solicitud y lo avisa.

## Privacidad

- El texto y el resultado se procesan solo en tu navegador. No se envían, no se guardan y no se registran.
- Sin servidor propio, cookies, analítica, fuentes ni scripts externos. La política de seguridad de la página incluye `connect-src 'none'`.
- `localStorage` guarda únicamente las casillas y las opciones de formato.
- La página se aloja en GitHub Pages: GitHub puede registrar la IP de quien la visita, pero no recibe lo que se pega.
- Lo copiado queda en el portapapeles del equipo.

**Nunca subas informes reales a este repositorio**, tampoco en issues. Los tests usan solo datos ficticios.

## Desarrollo

Sin dependencias ni compilación. Requiere Node 22 para los tests.

```bash
node --test
```

Los módulos ES no cargan con `file://`, así que hace falta un servidor local:

```bash
python3 -m http.server 8000
```

| Archivo | Contenido |
|---|---|
| `js/examenes.js` | Catálogo: nombres, etiquetas, unidades, decimales y orden |
| `js/extraer.js` | Texto → datos (sin DOM) |
| `js/formato.js` | Datos → resumen (sin DOM) |
| `js/preferencias.js` | Casillas y opciones guardadas |
| `js/app.js` | Interfaz |

### Agregar un examen

1. En `js/examenes.js`, agrega una línea en su grupo, en la posición en que debe salir:

   ```js
   e('ldh', 'LDH', 'Lactato deshidrogenasa', null, 'U/l', ['Lactato deshidrogenasa (LDH)', 'LDH']),
   ```

   Los campos son: identificador, etiqueta, nombre en pantalla, decimales (`null` = los del informe), unidad y nombres exactos del informe. Agrega `oculto` al final si debe venir desmarcado. Si la unidad es nueva, agrégala a `UNIDADES`.

2. En `test/examenes.test.js`, agrega su caso a `CASOS`:

   ```js
   ['ldh', 'U/l', '220', 'LDH 220', 'Lactato deshidrogenasa (LDH)', 'LDH'],
   ```

3. Ejecuta `node --test`. La casilla aparece sola en la página.

## Sin validar con informes reales

- Gases arteriales y otros líquidos.
- Orina completa y cultivos del formato actual, y cualquier cultivo positivo.
- Amilasa, magnesio, VHS con resultado, prealbúmina, LDL, HDL y reticulocitos: sus nombres vienen de la extensión original.
- VIH, sífilis y el resto de la serología: se muestran en «No reconocidos», sin clasificar.
- Informes de otros laboratorios o copiados de otra forma.

## Licencia

MIT. Adaptación de [Extractor de Laboratorio](https://github.com/Vectorvr10/Extractor-Laboratorio---Extensi-n), de vectorvr10. No está respaldada por ninguna institución.
