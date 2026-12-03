// Convierte los textos de content-src/ en un paquete JSON por idioma: content/<idioma>/pack.json
// Uso: npm run build-content            (todos)
//      npm run build-content -- fr it   (solo algunos)
import fs from 'node:fs'
import path from 'node:path'
import { LANGS, langInfo, stripArticle } from '../src/lib/languages.ts'
import { pronNote } from './pron.mjs'
import { translit } from './translit.mjs'

const root = path.resolve(import.meta.dirname, '..')
const src = path.join(root, 'content-src')
const problems = []
const read = (f) => fs.readFileSync(path.join(src, f), 'utf8').replace(/\r/g, '').split('\n').filter((l) => l.trim())
const slug = (s) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\d]+/gu, '-').replace(/^-|-$/g, '')

/* ---------- Base común en español ---------- */
const base = []
for (const f of ['base-a1.txt', 'base-a2.txt', 'base-b1.txt']) {
  let u
  for (const line of read(f)) {
    let m
    if ((m = line.match(/^# (\d+)\|(\w+)\|(.+)\|(.+)$/))) {
      u = { n: +m[1], level: m[2], title: m[3], emoji: m[4], items: {}, story: { lines: [], questions: [] } }
      base.push(u)
    } else if ((m = line.match(/^(\d+) (.+)$/))) {
      const [es, emoji, exEs] = m[2].split('|')
      if (u.items[m[1]]) problems.push(`base unidad ${u.n}: número ${m[1]} repetido`)
      u.items[m[1]] = { es, emoji, exEs }
    } else if (line.startsWith('S ')) u.story.titleEs = line.slice(2)
    else if (line.startsWith('s ')) u.story.lines.push(line.slice(2))
    else if (line.startsWith('q ')) {
      const [q, ...options] = line.slice(2).split('|')
      u.story.questions.push({ q, options })
    } else problems.push(`${f}: línea no reconocida: ${line}`)
  }
}
const survivalBase = []
for (const line of read('base-survival.txt')) {
  let m
  if ((m = line.match(/^## (.+)\|(.+)$/))) survivalBase.push({ title: m[1], emoji: m[2], items: [] })
  else if ((m = line.match(/^(\d+) (.+)$/))) survivalBase.at(-1).items.push([m[1], m[2]])
}

/* ---------- Un idioma ---------- */
const segmenters = {}
function tokenize(lang, text) {
  segmenters[lang] ??= new Intl.Segmenter(lang, { granularity: 'word' })
  return [...segmenters[lang].segment(text)].filter((s) => s.isWordLike).map((s) => s.segment)
}
const GENDER = {
  de: { der: 'm', die: 'f', das: 'n' },
  fr: { le: 'm', la: 'f' },
  it: { il: 'm', lo: 'm', la: 'f', i: 'm', gli: 'm', le: 'f' },
  pt: { o: 'm', a: 'f', os: 'm', as: 'f' },
  ca: { el: 'm', la: 'f', els: 'm', les: 'f' },
  nl: { de: 'c', het: 'n' },
}

/** "texto <transcripción>" → [texto, transcripción] (automática si el idioma la tiene). */
function splitTr(lang, s) {
  const m = s.match(/^(.*?)\s*<(.+)>\s*$/)
  if (m) return [m[1], m[2]]
  return [s, translit[lang]?.(s.replace(/[[\]]/g, ''))]
}

function makeItem(lang, kind, b, raw, where) {
  const info = langInfo(lang)
  const [t0, exRaw, note, exEs] = raw.split('|').map((x) => x.trim())
  let [t, tr] = splitTr(lang, t0)
  let gender
  const g = t.match(/\s*\(([mf])\)/)
  if (g) {
    gender = g[1]
    t = t.replace(g[0], '')
  }
  const [text, ...alt] = t.split('/').map((x) => x.trim())
  if (tr && !t0.includes('<') && alt.length) tr = translit[lang](text)
  if (kind === 'word' && !gender && text.includes(' ')) gender = GENDER[lang]?.[text.split(' ')[0].toLowerCase()]
  const it = { id: (kind === 'phrase' ? 'f-' : '') + slug(b.es), kind, text, es: b.es }
  if (tr) it.tr = tr
  if (alt.length) it.alt = alt
  if (b.es.includes('/')) it.esAlt = b.es.split('/').map((x) => x.trim())
  if (b.emoji) it.emoji = b.emoji
  if (gender) it.gender = gender
  const n = note || pronNote(lang, text)
  if (n) it.note = n
  if (info.noSpaces) it.tokens = tokenize(lang, text)
  if (kind !== 'word') return it

  if (!exRaw) {
    problems.push(`${where}: «${text}» no tiene ejemplo`)
    return it
  }
  const [exB, exTr] = splitTr(lang, exRaw)
  it.ex = exB.replace(/[[\]]/g, '')
  if (exTr) it.exTr = exTr
  it.exEs = exEs || b.exEs
  if (info.noSpaces) it.exTokens = tokenize(lang, it.ex)
  const br = exB.match(/\[(.+?)\]/)
  if (br) it.cloze = br[1]
  else {
    for (const cand of [text, stripArticle(text, lang), ...alt, ...alt.map((a) => stripArticle(a, lang))]) {
      const esc = cand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const re = info.noSpaces ? new RegExp(esc) : new RegExp(`(?<![\\p{L}\\p{M}])${esc}(?![\\p{L}\\p{M}])`, 'iu')
      const m = it.ex.match(re)
      if (m) {
        it.cloze = m[0]
        break
      }
    }
    if (!it.cloze) problems.push(`${where}: el ejemplo no usa «${text}»: ${it.ex}`)
  }
  return it
}

function alphabetUnit(lang) {
  const unit = { id: 'u0', n: 0, level: 'A1', title: 'Aprende a leer', emoji: '🔤', alphabet: true, items: [], lessons: [] }
  for (const line of read(`${lang}-abc.txt`)) {
    if (line.startsWith('T ')) unit.tip = line.slice(2)
    else if (line.startsWith('# ')) unit.lessons.push([])
    else {
      const [text, es, note, ex] = line.split('|')
      const it = { id: 'c-' + [...text].map((c) => c.codePointAt(0).toString(16)).join('-'), kind: 'char', text, es }
      if (es.includes('/')) it.esAlt = es.split('/')
      if (note) it.note = note
      // Ejemplo: «palabra (transcripción): significado»
      const m = ex?.match(/^(.+?) [(](.+?)[)]: (.+)$/)
      if (m) [, it.ex, it.exTr, it.exEs] = m
      else problems.push(`${lang}-abc: el ejemplo de «${text}» debe ser «palabra (lectura): significado»`)
      unit.items.push(it)
      unit.lessons.at(-1).push(it.id)
    }
  }
  return unit
}

function buildLang(lang) {
  const units = {}
  const surv = {}
  let cur
  for (const f of fs.readdirSync(src).filter((f) => f.startsWith(lang + '-') && !f.includes('-abc')).sort()) {
    for (const line of read(f)) {
      let m
      if (line === '# S') cur = surv
      else if ((m = line.match(/^# (\d+)$/))) cur = units[m[1]] = { items: {}, lines: [] }
      else if ((m = line.match(/^(\d+) (.+)$/))) {
        const box = cur === surv ? surv : cur.items
        if (box[m[1]]) problems.push(`${f}: número ${m[1]} repetido: ${line}`)
        box[m[1]] = m[2]
      } else if (line.startsWith('T ')) cur.tip = line.slice(2)
      else if (line.startsWith('S ')) cur.title = line.slice(2)
      else if (line.startsWith('s ')) cur.lines.push(line.slice(2))
      else problems.push(`${f}: línea no reconocida: ${line}`)
    }
  }
  const pack = { lang, version: 1, units: [], survival: [] }
  if (fs.existsSync(path.join(src, `${lang}-abc.txt`))) pack.units.push(alphabetUnit(lang))

  for (const b of base) {
    const l = units[b.n]
    if (!l) continue
    const where = `${lang} unidad ${b.n}`
    const items = []
    for (const [num, bi] of Object.entries(b.items)) {
      if (!l.items[num]) {
        problems.push(`${where}: falta el ${num} (${bi.es})`)
        continue
      }
      items.push(makeItem(lang, bi.exEs ? 'word' : 'phrase', bi, l.items[num], `${where}.${num}`))
    }
    // 5 lecciones de 6 elementos: 5 palabras y 1 frase (la última, 4 y 2)
    const words = items.filter((i) => i.kind === 'word')
    const phrases = items.filter((i) => i.kind === 'phrase')
    const lessons = Array.from({ length: 5 }, () => [])
    words.forEach((w, i) => lessons[Math.min(4, Math.floor(i / 5))].push(w.id))
    phrases.forEach((p, i) => lessons[Math.min(4, i)].push(p.id))
    if (l.lines.length !== b.story.lines.length) problems.push(`${where}: la historia tiene ${l.lines.length} frases y deberían ser ${b.story.lines.length}`)
    const lines = l.lines.map((raw, i) => {
      const news = []
      const plain = raw.replace(/\[([^\]=]+)=([^\]]+)\]/g, (_, w, es) => {
        news.push({ w, es })
        return w
      })
      const [text, tr] = splitTr(lang, plain)
      return { text, ...(tr && { tr }), es: b.story.lines[i], ...(news.length && { news }) }
    })
    const story = { title: splitTr(lang, l.title ?? '')[0], titleEs: b.story.titleEs, lines, questions: b.story.questions }
    pack.units.push({ id: `u${b.n}`, n: b.n, level: b.level, title: b.title, emoji: b.emoji, tip: l.tip, items, lessons, story })
  }

  for (const cat of survivalBase) {
    const items = []
    for (const [n, es] of cat.items) {
      if (!surv[n]) problems.push(`${lang} supervivencia: falta la ${n} (${es})`)
      else items.push({ ...makeItem(lang, 'phrase', { es }, surv[n], `${lang} supervivencia ${n}`), id: 's-' + slug(es) })
    }
    pack.survival.push({ title: cat.title, emoji: cat.emoji, items })
  }
  if (!pack.units.length) return
  fs.mkdirSync(path.join(root, 'content', lang), { recursive: true })
  fs.writeFileSync(path.join(root, 'content', lang, 'pack.json'), JSON.stringify(pack, null, 1) + '\n')
  const all = [...pack.units.flatMap((u) => u.items), ...pack.survival.flatMap((c) => c.items)]
  const count = (k) => all.filter((i) => i.kind === k).length
  console.log(`${lang}: ${pack.units.length} unidades, ${count('word')} palabras, ${count('phrase')} frases${count('char') ? `, ${count('char')} letras` : ''}`)
}

const only = process.argv.slice(2)
const have = new Set(fs.readdirSync(src).filter((f) => !f.startsWith('base')).map((f) => f.split('-')[0]))
for (const l of LANGS) if (have.has(l.code) && (!only.length || only.includes(l.code))) buildLang(l.code)
if (problems.length) {
  console.error(`\n${problems.length} problemas:\n${problems.join('\n')}`)
  process.exit(1)
}
