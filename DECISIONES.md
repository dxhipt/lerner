# Decisiones

## Idiomas y variantes

| Idioma | Variante |
|---|---|
| Inglés | Estándar, con ortografía y voz de Estados Unidos |
| Francés | De Francia |
| Italiano | Estándar |
| Alemán | Estándar de Alemania |
| Portugués | De Brasil |
| Catalán | Central (Barcelona) |
| Neerlandés | De los Países Bajos |
| Japonés | Cortés (です / ます), con romaji Hepburn |
| Coreano | Cortés informal (-요), con romanización oficial revisada |
| Chino | Mandarín, caracteres simplificados y pinyin |
| Ruso | Estándar, con transcripción letra a letra |
| Árabe | Estándar moderno, sin vocales finales, con transcripción |
| Turco | De Estambul |

## Cantidad de contenido

- **Fase 1** (inglés, francés, italiano, alemán, portugués): 50 unidades de A1 a B1, 1.200 palabras, 300 frases y 100 de supervivencia.
- **Fase 2** (los otros 8): 20 unidades de A1, 480 palabras, 120 frases y 100 de supervivencia. El mínimo de 1.200 palabras se pedía para la fase 1. Se pueden ampliar con archivos `-a2.txt` y `-b1.txt`, sin tocar la aplicación.
- Japonés, coreano, chino, ruso y árabe empiezan con «Aprende a leer». Se puede saltar desde su botón «Consejo».
- El contenido está escrito y revisado por Claude. No lo ha revisado ningún hablante nativo. Los idiomas con más riesgo de errores son árabe, coreano, japonés y turco. Para eso está el botón de la bandera en cada ejercicio.

## Cómo se genera el contenido

- Una sola base en español (`content-src/base-*.txt`) fija las palabras, los ejemplos y las historias. Cada idioma solo añade su traducción, así todos comparten unidades.
- `npm run build-content` la convierte en `content/<idioma>/pack.json` y `npm run validate-content` lo comprueba.
- El identificador de cada palabra sale de su texto en español. Corregir la traducción conserva el progreso; cambiar el texto español de una palabra lo reinicia para ella.
- Una palabra lleva un ejemplo; una frase es su propio ejemplo.
- La transcripción de ruso, coreano y chino es automática (`scripts/translit.mjs`). La de japonés y árabe está escrita a mano.

## Aprendizaje

- **FSRS** (`ts-fsrs`) con intervalos en días, sin pasos de minutos: el repaso dentro de la lección ya lo hace la propia lección.
- Cada palabra recibe una nota por sesión, la peor que haya sacado: fallo, casi o acierto.
- «Dominada» significa que la recordarías con unas 3 semanas sin verla (estabilidad de 21 días o más).
- Un acento olvidado o una letra mal cuentan como «casi». En palabras de menos de 5 letras no se perdona ninguna letra.
- En idiomas con otro alfabeto se puede responder con la transcripción, sin tonos ni acentos.
- La racha se calcula con los días de actividad guardados. Cada 7 días seguidos se gana un protector, con un máximo de 2.

## Técnica

- Los datos viven en el móvil (IndexedDB con Dexie). No hay servidor, cuentas ni estadísticas.
- Los 13 idiomas se guardan en la primera visita (unos 3,6 MB), así que cualquiera se puede empezar sin conexión.
- Las voces son las del sistema. No hay audios grabados: pesarían mucho y no serían gratis.
- El reconocimiento de voz es opcional y depende de Safari. Si no está, escuchas, repites y te evalúas.
- Las rutas son relativas, por eso sirve igual en GitHub Pages, Netlify o Vercel.
- El árabe se muestra de derecha a izquierda; la interfaz sigue en español y de izquierda a derecha.
