# Lerner

Aplicación para aprender idiomas desde el iPhone. Es gratis, funciona sin conexión y no necesita cuenta.

## Instalarla en el iPhone

> **Instálala antes de empezar a estudiar.** La aplicación instalada no comparte el progreso con la pestaña de Safari. Si ya has empezado en Safari, exporta una copia en Ajustes e impórtala en la aplicación.

1. Abre la dirección de Lerner en **Safari**.
2. Toca **Compartir** (el cuadrado con la flecha).
3. Elige **Añadir a pantalla de inicio** y después **Añadir**.
4. Abre Lerner desde el icono, con conexión la primera vez. Después ya funciona sin ella.

## Mejores voces

Lerner usa las voces del iPhone. Las que vienen de serie son básicas, pero hay otras mejores y gratis:

1. Abre **Ajustes → Accesibilidad → Contenido leído → Voces**. Según la versión de iOS, puede llamarse «Leer y hablar».
2. Elige el idioma y una voz **Mejorada** o **Premium**.
3. Descárgala con Wi-Fi, cierra Lerner del todo y vuelve a abrirlo.
4. En Lerner, ve a **Ajustes** y elige la voz.

Si no se oye nada, sube el volumen y mira que el iPhone no esté en silencio.

## Copias de seguridad

El progreso está solo en tu móvil. Si borras la aplicación, se pierde.

- **Guardar**: Ajustes → **Exportar copia** → guárdala en Archivos o en iCloud Drive. Hazlo una vez al mes.
- **Recuperar**: Ajustes → **Importar copia** → elige el archivo. Sustituye lo que haya en ese móvil.

## Probarla desde el PC

Necesitas [Node.js](https://nodejs.org) 24 o posterior. La primera vez, en esta carpeta:

```powershell
npm install
```

Para abrirla desde el iPhone, con los dos aparatos en la misma Wi-Fi:

```powershell
npm run dev -- --host
```

Abre en Safari la dirección que aparece como **Network**, del tipo `http://192.168.1.19:5173`. Si salen varias, usa la que pone **Wi-Fi**.

Esta forma sirve solo para probar. Sin HTTPS, el iPhone no guarda la aplicación para usarla sin conexión ni deja usar el micrófono.

### Si el iPhone no la abre

Casi siempre es el Firewall de Windows. Abre PowerShell **como administrador** y permite el puerto solo para los aparatos de tu red:

```powershell
New-NetFirewallRule -DisplayName "Lerner (pruebas)" -Direction Inbound -Protocol TCP -LocalPort 5173 -RemoteAddress LocalSubnet -Action Allow -Profile Any
```

Cuando termines de probar, quítalo:

```powershell
Remove-NetFirewallRule -DisplayName "Lerner (pruebas)"
```

## Publicarla gratis con HTTPS

### Opción A: GitHub Pages (se actualiza sola)

1. Crea una cuenta en [github.com](https://github.com) si no tienes.
2. Crea un repositorio en [github.com/new](https://github.com/new): nombre `lerner`, **Public** y sin marcar nada más.
3. En el repositorio, entra en **Settings → Pages** y en **Source** elige **GitHub Actions**.
4. En esta carpeta, ejecuta lo siguiente cambiando `TU_USUARIO`:

```powershell
git init -b main
```

```powershell
git add .
```

```powershell
git commit -m "Primera versión de Lerner"
```

```powershell
git remote add origin https://github.com/TU_USUARIO/lerner.git
```

```powershell
git push -u origin main
```

5. Mira la pestaña **Actions**. Cuando «Publicar» salga en verde, la aplicación estará en `https://TU_USUARIO.github.io/lerner/`.

El repositorio es público: cualquiera puede ver el código y el nombre y correo de tus commits. Tu progreso no se sube nunca. Para no mostrar tu correo, usa el que GitHub te da en **Settings → Emails → Keep my email addresses private**.

### Opción B: Netlify (arrastrar una carpeta)

1. Ejecuta `npm run build`. Se crea la carpeta `dist`.
2. Entra en [app.netlify.com/drop](https://app.netlify.com/drop) y arrastra `dist`.
3. Crea la cuenta gratuita para que la dirección no caduque.

Para actualizarla, repite los pasos en el mismo sitio. Si cambias de dirección, el progreso no te sigue: exporta una copia antes.

## Corregir el contenido

En cualquier ejercicio, toca la **bandera** para apuntar un error. La lista está en Ajustes → Errores reportados.

Los textos están en `content-src/`, un archivo por idioma y nivel (`fr-a1.txt`, `fr-a2.txt`…). Se editan con el Bloc de notas:

```
# 5                                     número de unidad
T consejo en español
1 l'eau (f)|De l'eau, s'il vous plaît   número, palabra y ejemplo
19 bon|Le café est [bon]|nota           entre corchetes, el hueco del ejercicio
25 J'ai faim                            del 25 al 30 son frases
S título de la historia
s una frase de la historia
```

- Varias respuestas válidas se separan con `/`: `salut/bonjour`.
- El ejemplo debe contener la palabra tal cual, o llevar entre corchetes la forma que aparece.
- El ejemplo debe significar lo mismo que el español de `base-a1.txt`. Si no, añade la traducción tras otra barra: `palabra|ejemplo|nota|traducción`.
- En japonés y árabe, la transcripción va al final entre `< >`.
- Las 100 frases de supervivencia están al final del archivo `-a1`, tras `# S`.

Después, comprueba el resultado:

```powershell
npm run build
```

Si algo está mal, dice el idioma, la unidad y la palabra. Corregir una traducción no borra tu progreso. Cambiar el texto español de `base-*.txt` sí lo reinicia para esa palabra.

Los consejos de pronunciación y las series recomendadas están en `src/lib/tips.ts`.

## Añadir un idioma

1. Añade una línea en `src/lib/languages.ts` con su código, nombre, bandera y código de voz.
2. Copia `content-src/it-a1.txt` con el código nuevo, por ejemplo `sv-a1.txt`, y traduce cada línea.
3. Si tiene otro alfabeto, crea también `sv-abc.txt`. Usa `ru-abc.txt` como modelo.
4. Añade sus consejos de pronunciación en `src/lib/tips.ts`.
5. Ejecuta `npm run build`.

Puedes empezar solo con A1 y añadir `-a2` y `-b1` más adelante.

## Órdenes útiles

| Orden | Qué hace |
|---|---|
| `npm run dev` | Abre la aplicación en el PC |
| `npm run build` | Genera y comprueba el contenido, y compila en `dist` |
| `npm test` | Pasa las pruebas de la lógica y del contenido |
| `npm run e2e` | Recorre la aplicación entera en Edge, a tamaño de iPhone |
| `npm run e2e -- webkit ja` | Lo mismo con el motor de Safari, en japonés |

Las decisiones de diseño están en [DECISIONES.md](DECISIONES.md).
