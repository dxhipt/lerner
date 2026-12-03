import { normalize } from './answer'
import type { CardRow } from './db'
import { langInfo } from './languages'
import type { Item, Pack, Story, Unit } from './types'

export type Exercise =
  | { type: 'new'; item: Item }
  | { type: 'choose'; item: Item; dir: 'toEs' | 'fromEs'; options: Item[] }
  | { type: 'listen'; item: Item; options: Item[] }
  | { type: 'build'; item: Item; es: string; text: string; tr?: string; answer: string[]; bank: string[] }
  | { type: 'match'; item: Item; items: Item[] }
  | { type: 'cloze'; item: Item; before: string; after: string; options: string[] }
  | { type: 'write'; item: Item; dir: 'toEs' | 'fromEs' }
  | { type: 'dictation'; item: Item }
  | { type: 'speak'; item: Item; text: string; tr?: string; es: string }
export type ExerciseType = Exercise['type']

export type Rng = () => number
export function shuffle<T>(a: readonly T[], rng: Rng = Math.random): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

export const splitWords = (text: string) => text.split(/\s+/).map((w) => w.replace(/^[¿¡«"“]+|[.,;:!?»"”…؟،]+$/g, '')).filter(Boolean)

// En las letras cuentan los signos de vocal, que «normalize» quita.
const forms = (i: Item) => (i.kind === 'char' ? [i.text] : [i.text, ...(i.alt ?? [])].map(normalize))
const meanings = (i: Item) => [i.es, ...(i.esAlt ?? [])].map((s) => normalize(s))
/** Dos elementos no pueden salir juntos como opciones si alguna respuesta valdría para ambos. */
const clash = (a: Item, b: Item) =>
  a.id === b.id || forms(a).some((f) => forms(b).includes(f)) || meanings(a).some((m) => meanings(b).includes(m)) || (!!a.tr && a.tr === b.tr)

/** Elige n elementos parecidos al dado que no se confundan con él ni entre sí. */
export function distractors(item: Item, pool: Item[], n: number, rng: Rng): Item[] {
  const out: Item[] = []
  for (const c of shuffle(pool.filter((p) => p.kind === item.kind), rng)) {
    if (out.length === n) break
    if (![item, ...out].some((x) => clash(x, c))) out.push(c)
  }
  return out
}

const options = (item: Item, pool: Item[], rng: Rng) => shuffle([item, ...distractors(item, pool, 3, rng)], rng)

/** Crea un ejercicio del tipo pedido, o el más cercano que permita el elemento. */
export function make(type: ExerciseType, item: Item, pool: Item[], lang: string, rng: Rng = Math.random): Exercise {
  const choose = (dir: 'toEs' | 'fromEs'): Exercise => ({ type: 'choose', item, dir, options: options(item, pool, rng) })
  switch (type) {
    case 'new':
    case 'dictation':
      return { type, item }
    case 'listen':
      return { type, item, options: options(item, pool, rng) }
    case 'build': {
      if (item.kind === 'char') return choose('fromEs')
      const useEx = item.kind === 'word' && !!item.ex
      const text = useEx ? item.ex! : item.text
      const tokensOf = (i: Item, ex: boolean) => {
        if (langInfo(lang).noSpaces) return (ex ? i.exTokens : i.tokens) ?? []
        return splitWords(ex ? i.ex! : i.text)
      }
      const answer = tokensOf(item, useEx)
      if (answer.length < 2) return choose('fromEs')
      const have = new Set(answer.map(normalize))
      const traps: string[] = []
      for (const p of shuffle(pool.filter((p) => p.kind !== 'char'), rng)) {
        for (const w of tokensOf(p, p.kind === 'word' && !!p.ex)) {
          const k = normalize(w)
          if (traps.length < 3 && k && !have.has(k)) {
            traps.push(w)
            have.add(k)
            break
          }
        }
        if (traps.length >= 3) break
      }
      return { type, item, text, tr: useEx ? item.exTr : item.tr, es: useEx ? item.exEs! : item.es, answer, bank: shuffle([...answer, ...traps], rng) }
    }
    case 'cloze': {
      if (!item.ex || !item.cloze) return choose('fromEs')
      const at = item.ex.indexOf(item.cloze)
      const seen = new Set(forms(item).concat(normalize(item.cloze)))
      const opts: string[] = []
      for (const d of shuffle(pool, rng)) {
        // La distracción no puede ser otra palabra que también encaje por significado.
        if (opts.length < 3 && d.cloze && !seen.has(normalize(d.cloze)) && !clash(d, item)) {
          seen.add(normalize(d.cloze))
          opts.push(d.cloze)
        }
      }
      return { type, item, before: item.ex.slice(0, at), after: item.ex.slice(at + item.cloze.length), options: shuffle([item.cloze, ...opts], rng) }
    }
    case 'write':
      return item.kind === 'char' ? { type, item, dir: 'toEs' } : { type, item, dir: 'fromEs' }
    case 'speak': {
      const useEx = item.kind === 'word' && !!item.ex
      return useEx ? { type, item, text: item.ex!, tr: item.exTr, es: item.exEs! } : { type, item, text: item.text, tr: item.tr, es: item.es }
    }
    case 'match': {
      const items = [item, ...distractors(item, pool, 4, rng)]
      return items.length < 3 ? choose('toEs') : { type, item, items }
    }
    case 'choose':
      return choose(rng() < 0.5 ? 'toEs' : 'fromEs')
  }
}

/** Elementos ya vistos hasta una unidad, para usarlos como distracciones. */
export function poolFor(pack: Pack, unit: Unit): Item[] {
  if (unit.alphabet) return unit.items
  const upTo = pack.units.filter((u) => !u.alphabet && u.n <= unit.n && u.n > unit.n - 4).flatMap((u) => u.items)
  return upTo.length ? upTo : unit.items
}

/**
 * Lección: cada elemento nuevo se presenta y enseguida se reconoce; luego se construye,
 * se escribe y se dice en voz alta, mezclado con algún repaso.
 */
export function lessonExercises(pack: Pack, unit: Unit, lessonIdx: number, review: Item[], rng: Rng = Math.random): Exercise[] {
  const byId = new Map(unit.items.map((i) => [i.id, i]))
  const items = unit.lessons[lessonIdx].map((id) => byId.get(id)!)
  const pool = poolFor(pack, unit)
  const mk = (t: ExerciseType, i: Item, p = pool) => make(t, i, p, pack.lang, rng)
  const out: Exercise[] = []

  if (unit.alphabet) {
    items.forEach((i, n) => {
      out.push(mk('new', i), { type: 'choose', item: i, dir: n % 2 ? 'fromEs' : 'toEs', options: options(i, pool, rng) })
    })
    out.push(...shuffle(items, rng).map((i) => mk('listen', i)))
    out.push({ type: 'match', item: items[0], items: shuffle(items, rng).slice(0, 5) })
    out.push(...shuffle(items, rng).map((i) => mk('write', i)))
    return out
  }

  // 1. Presentar y reconocer, de tres en tres
  for (let i = 0; i < items.length; i += 3) {
    const group = items.slice(i, i + 3)
    out.push(...group.map((it) => mk('new', it)))
    out.push(...shuffle(group, rng).map((it, n): Exercise => (n === 2 ? mk('listen', it) : { type: 'choose', item: it, dir: n ? 'fromEs' : 'toEs', options: options(it, pool, rng) })))
  }
  // 2. Parejas con todo lo nuevo
  const pairs: Item[] = []
  for (const it of shuffle(items, rng)) if (pairs.length < 5 && !pairs.some((p) => clash(p, it))) pairs.push(it)
  out.push({ type: 'match', item: pairs[0], items: pairs })
  // 3. Construir, completar, escribir, dictado
  const words = shuffle(items.filter((i) => i.kind === 'word'), rng)
  const phrases = items.filter((i) => i.kind === 'phrase')
  const production: Exercise[] = []
  words.forEach((w, n) => production.push(mk((['build', 'cloze', 'write', 'dictation', 'build'] as const)[n % 5], w)))
  phrases.forEach((p) => production.push(mk('build', p)))
  // 4. Repaso intercalado
  const old = review.slice(0, 3).map((r, n) => mk((['write', 'listen', 'build'] as const)[n], r, [...pool, ...review]))
  out.push(...shuffle([...production, ...old], rng))
  // 5. Decir en voz alta y, para terminar, escribir una frase
  out.push(mk('speak', phrases[0] ?? words[0]))
  out.push(mk('write', words[1] ?? items[0]))
  return out
}

/** Repaso: cuanto más firme está el recuerdo, más difícil es el ejercicio. */
export function reviewExercises(lang: string, due: { item: Item; card?: CardRow }[], pool: Item[], rng: Rng = Math.random): Exercise[] {
  const EASY = ['choose', 'listen', 'cloze'] as const
  const MID = ['build', 'cloze', 'listen', 'build'] as const
  const HARD = ['write', 'dictation', 'build', 'write', 'speak'] as const
  return due.map(({ item, card }, n) => {
    const s = card?.stability ?? 0
    const set: readonly ExerciseType[] = item.kind === 'char' ? ['choose', 'listen', 'write'] : s < 4 ? EASY : s < 12 ? MID : HARD
    return make(set[n % set.length], item, pool, lang, rng)
  })
}

/* ---------- Prueba de nivel ---------- */
/** Unidades en las que se pregunta: de 3 en 3, cada vez más difíciles. */
export function placementSteps(pack: Pack): Unit[] {
  const units = pack.units.filter((u) => !u.alphabet)
  return units.filter((_, i) => i % 4 === 1 || i === units.length - 1)
}
export function placementQuestions(pack: Pack, unit: Unit, rng: Rng = Math.random): Exercise[] {
  const pool = unit.items
  const words = shuffle(unit.items.filter((i) => i.kind === 'word'), rng)
  return [
    { type: 'choose', item: words[0], dir: 'toEs', options: options(words[0], pool, rng) },
    make('build', words[1], pool, pack.lang, rng),
  ]
}

/* ---------- Historias ---------- */
export const storyQuestions = (s: Story, rng: Rng = Math.random) => s.questions.map((q) => ({ q: q.q, right: q.options[0], options: shuffle(q.options, rng) }))

/* ---------- Camino ---------- */
export interface PathNode { id: string; unit: Unit; kind: 'lesson' | 'story'; index: number }
export const pathNodes = (pack: Pack): PathNode[] =>
  pack.units.flatMap((unit) => [
    ...unit.lessons.map((_, index): PathNode => ({ id: `${unit.id}-${index}`, unit, kind: 'lesson', index })),
    ...(unit.story ? [{ id: `${unit.id}-s`, unit, kind: 'story' as const, index: unit.lessons.length }] : []),
  ])
/** Primer nodo sin hacer a partir de la unidad donde empezó la persona. */
export const currentNode = (nodes: PathNode[], done: Set<string>, start: number) => nodes.find((n) => n.unit.n >= start && !done.has(n.id))
