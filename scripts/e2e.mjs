// Prueba completa en 390×844 contra la versión compilada.
// Uso: npm run build && npm run e2e            (Edge)
//      npm run e2e -- webkit ja               (motor de Safari, en japonés)
import fs from 'node:fs'
import path from 'node:path'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { langInfo } from '../src/lib/languages.ts'

const [engine = 'edge', code = 'en'] = process.argv.slice(2)
const root = path.resolve(import.meta.dirname, '..')
const shots = path.join(root, 'test-results', `${engine}-${code}`)
fs.mkdirSync(shots, { recursive: true })
const pack = JSON.parse(fs.readFileSync(path.join(root, 'content', code, 'pack.json'), 'utf8'))
const items = [...pack.units.flatMap((u) => u.items), ...pack.survival.flatMap((c) => c.items)]

const server = await preview({ root, preview: { port: 4179, strictPort: true } })
const url = 'http://localhost:4179/'
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'es-ES', acceptDownloads: true })
const page = await ctx.newPage()
page.setDefaultTimeout(8000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
const shot = (n) => page.screenshot({ path: path.join(shots, `${n}.png`) })
const btn = (name, exact = true) => page.getByRole('button', { name, exact })
const step = (t) => console.log('·', t)
const assert = (ok, msg) => {
  if (!ok) throw new Error(`FALLO: ${msg}`)
}

/** Nada debe salirse por los lados. */
async function noOverflow(where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  assert(!wide, `desborda a lo ancho en ${where}`)
}
/** Todos los botones visibles deben medir al menos 48 px de alto. */
async function bigTargets(where) {
  const small = await page.evaluate(() => [...document.querySelectorAll('button, input:not([type=file]), select')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 47.5).map((b) => `${b.getAttribute('aria-label') ?? b.textContent} (${Math.round(b.getBoundingClientRect().height)})`))
  assert(!small.length, `botones pequeños en ${where}: ${small.join(', ')}`)
}

const seen = new Set()
/** Resuelve el ejercicio que haya en pantalla. Con fail=true, falla a propósito. */
async function solve(fail = false) {
  const title = (await page.locator('h2').first().textContent()).trim()
  if (!seen.has(title)) {
    seen.add(title)
    await page.waitForTimeout(350)
    await shot(`ej-${seen.size}-${title.replace(/[^\p{L}]+/gu, '-').slice(0, 30)}`)
    await noOverflow(title)
    await bigTargets(title)
  }
  if (/nueva$/.test(title)) {
    await btn('Lo tengo').click()
    return title
  }
  // Los datos del ejercicio salen del propio componente de React.
  const ex = await page.evaluate(() => {
    let f = document.querySelector('h2')
    f = f[Object.keys(f).find((k) => k.startsWith('__reactFiber$'))]
    while (f && !f.memoizedProps?.ex) f = f.return
    return f.memoizedProps.ex
  })
  const opts = page.locator('.grid > button.border-2')
  if (ex.type === 'choose' || ex.type === 'listen') {
    const i = ex.options.findIndex((o) => (o.id === ex.item.id) !== fail)
    await opts.nth(i).click()
  } else if (ex.type === 'cloze') await opts.nth(ex.options.findIndex((o) => (o === ex.item.cloze) !== fail)).click()
  else if (ex.type === 'build') {
    const used = []
    for (const w of fail ? ex.answer.slice(0, 1) : ex.answer) {
      const i = ex.bank.findIndex((b, k) => b === w && !used.includes(k))
      used.push(i)
      await page.getByLabel('Palabras').locator('> *').nth(i).click()
    }
    await btn('Comprobar').click()
  } else if (ex.type === 'match') {
    const cols = page.locator('.grid-cols-2 > div')
    for (const it of ex.items) {
      const es = cols.nth(1).getByRole('button', { name: it.es, exact: true })
      const left = cols.nth(0).locator('button', { has: page.getByText(it.text, { exact: true }) })
      await left.first().click()
      await es.first().click()
    }
  } else if (ex.type === 'write' || ex.type === 'dictation') {
    await page.locator('input').fill(fail ? 'zzzzzz' : ex.item.kind === 'char' || ex.dir === 'toEs' ? ex.item.es.split('/')[0] : ex.item.text)
    await page.keyboard.press('Enter')
  } else await btn('Me sale bien').click()
  const status = page.locator('[role=status].animate-sheet')
  await btn('Continuar').waitFor()
  if (fail) await shot('fallo')
  else assert(!(await status.getAttribute('class')).includes('bad-soft'), `la respuesta correcta se marcó mal en «${title}»: ${JSON.stringify(ex.item)}`)
  await btn('Continuar').click()
  await status.waitFor({ state: 'detached' }).catch(() => {})
  return title
}
async function playSession(failAt = -1) {
  for (let n = 0; n < 80; n++) {
    if (await page.getByText('precisión').isVisible()) return n
    const isNew = /nueva$/.test((await page.locator('h2').first().textContent()) ?? '')
    const fail = n >= failAt && failAt >= 0 && !isNew && !/parejas|voz alta/.test(await page.locator('h2').first().textContent())
    if (fail) failAt = -1
    await solve(fail)
    await page.waitForTimeout(60)
  }
  throw new Error('la sesión no termina')
}
const dbRows = (store) =>
  page.evaluate((s) => new Promise((ok, no) => {
    const r = indexedDB.open('lerner')
    r.onerror = () => no(r.error)
    r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).getAll(); q.onsuccess = () => { r.result.close(); ok(q.result) } }
  }), store)
const dismissVoice = async () => {
  await page.waitForTimeout(1800)
  if (await btn('Entendido').isVisible()) await btn('Entendido').click()
}

try {
  step('Onboarding')
  await page.goto(url)
  await btn('Empezar').waitFor()
  await shot('01-hola')
  await btn('Empezar').click()
  await page.waitForTimeout(350)
  await shot('02-idioma')
  await btn(langInfo(code).name, false).click()
  await btn('Viajar', false).click()
  await btn('Sé algo', false).click()

  step('Prueba de nivel')
  await btn('No lo sé').waitFor()
  await shot('03-prueba')
  await btn('No lo sé').click()
  await btn('No lo sé').click()
  await page.getByText('¡Prueba terminada!').waitFor()
  await shot('04-resultado-prueba')
  await btn('Prefiero empezar de cero').click()
  await btn('10 minutos', false).click()

  step('Primera lección, con un fallo')
  await page.locator('h2').first().waitFor()
  await dismissVoice()
  const n = await playSession(4)
  await page.waitForTimeout(600)
  await shot('05-resultado')
  assert(n > 12, 'la lección es demasiado corta')
  await btn('Continuar').click()

  step('Inicio')
  await page.waitForTimeout(500)
  await shot('06-inicio')
  await noOverflow('inicio')
  await bigTargets('inicio')
  const lesson1 = pack.units[0].lessons[0]
  let cards = await dbRows('cards')
  assert(lesson1.every((id) => cards.some((c) => c.id === id)), 'no se han guardado todos los elementos nuevos')
  assert(cards.every((c) => c.due > Date.now()), 'un elemento recién aprendido ya está pendiente')
  assert((await dbRows('days'))[0].xp > 0, 'no hay XP')

  step('Resto de la primera unidad e historia')
  const total = pack.units[0].lessons.length
  for (let i = 1; i < Math.min(total, 5); i++) {
    await btn('Continuar').click()
    await playSession()
    await btn('Continuar').click()
    await page.waitForTimeout(250)
  }
  const story = pack.units.find((u) => u.story)
  if (pack.units[0].story) {
    await btn('Continuar').click()
    await page.getByText(story.story.lines[1].text).click()
    await page.waitForTimeout(300)
    await shot('07-historia')
    await noOverflow('historia')
    await btn('Ir a las preguntas').click()
    for (const q of story.story.questions) {
      await btn(q.options[0]).click()
      await btn('Continuar').click()
    }
    await page.getByText('¡Historia leída!').waitFor()
    await btn('Continuar').click()
  }

  if (pack.units[0].alphabet) {
    step('Saltar el alfabeto y hacer la unidad 1')
    await btn('Aprende a leer', false).first().click()
    await btn('Ya sé leer: saltar').click()
    await page.waitForTimeout(300)
    for (const _ of story.lessons) {
      await btn('Continuar').click()
      await playSession()
      await btn('Continuar').click()
      await page.waitForTimeout(250)
    }
    await btn('Continuar').click()
    await page.waitForTimeout(300)
    await shot('07-historia')
    await noOverflow('historia')
    await btn('Ir a las preguntas').click()
    for (const q of story.story.questions) {
      await btn(q.options[0]).click()
      await btn('Continuar').click()
    }
    await page.getByText('¡Historia leída!').waitFor()
    await btn('Continuar').click()
  }

  step('Repaso de lo pendiente')
  await page.evaluate(() => new Promise((ok) => {
    const r = indexedDB.open('lerner')
    r.onsuccess = () => {
      const t = r.result.transaction('cards', 'readwrite')
      const c = t.objectStore('cards')
      c.getAll().onsuccess = (e) => e.target.result.forEach((x, i) => c.put({ ...x, due: Date.now() - 1000, last: Date.now() - 5 * 864e5, stability: [2, 8, 20][i % 3] }))
      t.oncomplete = () => { r.result.close(); ok() }
    }
  }))
  await page.reload()
  await btn('Repaso', false).first().waitFor()
  await page.waitForTimeout(400)
  await shot('08-inicio-repaso')
  await btn('Repaso', false).first().click()
  await playSession()
  await btn('Continuar').click()
  const before = (await dbRows('cards')).filter((c) => c.due <= Date.now()).length
  assert(before === cards.length * 0 + (await dbRows('cards')).length - 15, 'el repaso no ha actualizado 15 elementos')

  step('Práctica')
  await btn('Práctica').click()
  await page.waitForTimeout(300)
  await shot('09-practica')
  await bigTargets('práctica')
  await btn('Supervivencia', false).click()
  await btn('Comer y beber', false).click()
  await shot('10-supervivencia')
  await noOverflow('supervivencia')
  await btn('Practicar').click()
  await playSession()
  await btn('Continuar').click()
  await btn('Volver').click()
  await btn('Mis palabras', false).click()
  await page.waitForTimeout(300)
  await shot('11-palabras')
  await noOverflow('palabras')
  await bigTargets('palabras')
  await page.getByLabel('Buscar palabra').fill('casa')
  await page.getByText('la casa').first().waitFor()
  await btn('Volver').click()
  await btn('Mejorar la pronunciación', false).click()
  await page.waitForTimeout(300)
  await shot('19-consejos')
  await noOverflow('consejos')
  await bigTargets('consejos')
  await page.getByText('Qué ver y escuchar').scrollIntoViewIfNeeded()
  await shot('20-consejos-series')
  await btn('Volver').click()
  await btn('Solo escuchar', false).click()
  await btn('Empezar').click()
  await page.waitForTimeout(700)
  await shot('12-escuchar')
  await btn('Salir').click()

  step('Progreso')
  await btn('Progreso').click()
  await page.getByText('nivel estimado').waitFor()
  await shot('13-progreso')
  await noOverflow('progreso')
  await page.getByText('Logros', { exact: true }).scrollIntoViewIfNeeded()
  await page.locator('.scroller').evaluate((e) => e.scrollTo(0, 99999))
  await shot('14-logros')

  step('Exportar, borrar e importar')
  await btn('Ajustes').click()
  await page.waitForTimeout(300)
  await shot('15-ajustes')
  await noOverflow('ajustes')
  await bigTargets('ajustes')
  // En la prueba se fuerza la descarga, porque no hay menú de compartir.
  await page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true }) })
  const [dl] = await Promise.all([page.waitForEvent('download'), btn('Exportar copia').click()])
  const copy = path.join(shots, 'copia.json')
  await dl.saveAs(copy)
  cards = await dbRows('cards')
  await btn('Borrar progreso').click()
  await page.waitForTimeout(350)
  await shot('16-borrar')
  await btn('Borrar todo').click()
  await btn('Empezar').waitFor()
  assert(!(await dbRows('cards')).length, 'quedan datos tras borrar')
  await btn('Empezar').click()
  await btn(langInfo(code).name, false).click()
  await btn('Trabajo', false).click()
  await btn('Empiezo de cero', false).click()
  await btn('minutos Suave', false).click()
  await page.locator('h2').first().waitFor()
  await dismissVoice()
  await btn('Salir').click()
  await btn('Ajustes').click()
  await page.getByLabel('Archivo de copia').setInputFiles({ name: 'mala.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await page.getByText('no es una copia de Lerner').waitFor()
  await page.getByLabel('Archivo de copia').setInputFiles(copy)
  await btn('Importar', true).click()
  await page.getByText('Progreso importado').waitFor()
  assert(JSON.stringify(await dbRows('cards')) === JSON.stringify(cards), 'la copia importada no es igual')

  step('Reportar error')
  await btn('Inicio').click()
  await btn('Continuar').click()
  await btn('Reportar error').click()
  await btn('Guardar').click()
  await btn('Seguir').click()
  await btn('Salir').click()
  await btn('Ajustes').click()
  await btn('Errores reportados (1)').click()
  await page.getByText('La traducción está mal').waitFor()
  await btn('Volver').click()

  step('Modo oscuro')
  await page.emulateMedia({ colorScheme: 'dark' })
  await btn('Inicio').click()
  await page.waitForTimeout(400)
  await shot('17-oscuro')

  step('Sin conexión')
  if (engine === 'webkit') console.log('  (omitido: Playwright no simula el service worker sin conexión en WebKit)')
  else {
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    await page.reload()
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await ctx.setOffline(true)
    await page.reload()
    await btn('Continuar').waitFor()
    // Un idioma que nunca se ha abierto también debe funcionar sin conexión.
    await page.getByRole('button', { name: /Cambiar/ }).click()
    await btn('Añadir otro idioma').click()
    const other = page.locator('.grid > button').first()
    if (await other.isVisible()) {
      await other.click()
      await btn('Cultura', false).click()
      await btn('Empiezo de cero', false).click()
      await btn('Lo tengo').waitFor()
      await shot('18-sin-conexion')
    }
  }
  assert(!errors.length, `errores en la consola:\n${[...new Set(errors)].join('\n')}`)
  console.log(`\nTodo bien (${engine}, ${code}). ${items.length} elementos. Tipos de ejercicio vistos: ${[...seen].join(' | ')}`)
} catch (e) {
  await shot('ERROR').catch(() => {})
  console.error(e.message, '\nErrores de consola:', [...new Set(errors)].join('\n') || 'ninguno')
  process.exitCode = 1
} finally {
  await browser.close()
  await server.close()
  process.exit()
}
