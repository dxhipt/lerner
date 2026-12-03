// Comprueba que cada content/<idioma>/pack.json cumple el esquema (ver src/lib/types.ts).
import fs from 'node:fs'
import path from 'node:path'
import { LANGS } from '../src/lib/languages.ts'

const dir = path.resolve(import.meta.dirname, '..', 'content')
const errors = []
// Escritura esperada por idioma, para detectar textos en el alfabeto equivocado.
const SCRIPT = {
  ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u,
  ko: /\p{Script=Hangul}/u,
  zh: /\p{Script=Han}/u,
  ru: /\p{Script=Cyrillic}/u,
  ar: /\p{Script=Arabic}/u,
}
const str = (v) => typeof v === 'string' && v !== '' && v === v.trim()

for (const lang of fs.readdirSync(dir)) {
  const err = (m) => errors.push(`${lang}: ${m}`)
  const info = LANGS.find((l) => l.code === lang)
  if (!info) {
    err('el idioma no está en src/lib/languages.ts')
    continue
  }
  let p
  try {
    p = JSON.parse(fs.readFileSync(path.join(dir, lang, 'pack.json'), 'utf8'))
  } catch (e) {
    err(`pack.json no se puede leer: ${e.message}`)
    continue
  }
  if (p.lang !== lang) err('el campo "lang" no coincide con la carpeta')
  const ids = new Set()
  const checkItem = (it, where) => {
    const w = `${where} «${it.text ?? it.id}»`
    if (!str(it.id) || !str(it.text) || !str(it.es)) err(`${w}: faltan id, text o es`)
    if (ids.has(it.id)) err(`${w}: id repetido ${it.id}`)
    ids.add(it.id)
    if (!['word', 'phrase', 'char'].includes(it.kind)) err(`${w}: kind no válido`)
    if (/[<>|[\]]|\s{2}/.test(it.text + ' ' + (it.ex ?? 'x'))) err(`${w}: marcas o espacios sobrantes`)
    if (it.gender && !['m', 'f', 'n', 'c'].includes(it.gender)) err(`${w}: género no válido`)
    if (it.kind === 'char') return
    if (SCRIPT[lang] && !SCRIPT[lang].test(it.text)) err(`${w}: alfabeto inesperado`)
    if (info.script && !str(it.tr)) err(`${w}: falta la transcripción`)
    if (info.noSpaces && !it.tokens?.length) err(`${w}: faltan las fichas`)
    if (it.kind !== 'word') return
    if (!str(it.ex) || !str(it.exEs)) err(`${w}: falta el ejemplo o su traducción`)
    else if (!it.cloze || !it.ex.includes(it.cloze)) err(`${w}: el ejemplo no usa la palabra`)
    if (!str(it.emoji)) err(`${w}: falta el emoji`)
    if (info.script && !str(it.exTr)) err(`${w}: falta la transcripción del ejemplo`)
  }
  for (const u of p.units) {
    const w = `unidad ${u.n}`
    if (!str(u.title) || !str(u.emoji) || !['A1', 'A2', 'B1'].includes(u.level)) err(`${w}: faltan datos`)
    if (!str(u.tip)) err(`${w}: falta el mini-consejo`)
    u.items.forEach((i) => checkItem(i, w))
    const inUnit = new Set(u.items.map((i) => i.id))
    const inLessons = u.lessons.flat()
    if (inLessons.length !== inUnit.size || inLessons.some((i) => !inUnit.has(i))) err(`${w}: las lecciones no cubren todos los elementos`)
    if (u.alphabet) continue
    if (u.lessons.length < 4 || u.lessons.length > 6) err(`${w}: debe tener 4-6 lecciones`)
    if (u.lessons.some((l) => l.length < 5 || l.length > 7)) err(`${w}: cada lección debe tener 5-7 elementos`)
    const s = u.story
    if (!s || !str(s.title) || s.lines.length < 3 || s.lines.some((l) => !str(l.text) || !str(l.es))) err(`${w}: historia incompleta`)
    if (s?.lines.some((l) => /[[\]=<>]/.test(l.text))) err(`${w}: marcas sobrantes en la historia`)
    if (s?.questions.length !== 3 || s.questions.some((q) => q.options.length !== 3)) err(`${w}: la historia necesita 3 preguntas con 3 opciones`)
  }
  const surv = p.survival.flatMap((c) => c.items)
  surv.forEach((i) => checkItem(i, 'supervivencia'))
  if (surv.length !== 100) err(`supervivencia: hay ${surv.length} frases y deben ser 100`)
  console.log(`${lang}: ${ids.size} elementos revisados`)
}
if (errors.length) {
  console.error(`\n${errors.length} errores:\n${errors.join('\n')}`)
  process.exit(1)
}
console.log('Contenido correcto.')
