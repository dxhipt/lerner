import { describe, expect, it } from 'vitest'
import { checkAnswer } from '../src/lib/answer'
import { parseBackup } from '../src/lib/db'
import { currentNode, lessonExercises, pathNodes, reviewExercises } from '../src/lib/exercises'
import { LANGS } from '../src/lib/languages'
import { TIPS } from '../src/lib/tips'
import { endOfToday, schedule, status } from '../src/lib/srs'
import { addDays, computeStreak } from '../src/lib/streak'
import type { Pack } from '../src/lib/types'

const packs = Object.values(import.meta.glob<Pack>('../content/*/pack.json', { eager: true, import: 'default' }))
const pack = packs.find((p) => p.lang === 'en')!
const DAY = 86_400_000

describe('corrección de respuestas', () => {
  const c = (input: string, accepted: string[], lang: string, tr?: string) => checkAnswer(input, accepted, lang, tr)
  it('ignora mayúsculas, puntuación y apóstrofos curvos', () => {
    expect(c('  HOW are you ', ['How are you?'], 'en').result).toBe('ok')
    expect(c('I’m lost', ["I'm lost"], 'en').result).toBe('ok')
  })
  it('acepta contracciones y alternativas', () => {
    expect(c('I do not know', ["I don't know"], 'en').result).toBe('ok')
    expect(c('hi', ['hello', 'hi'], 'en').result).toBe('ok')
  })
  it('avisa de la tilde', () => {
    expect(c('cafe', ['café'], 'fr')).toEqual({ result: 'almost', hint: 'Casi: ojo con la tilde' })
    expect(c('adios', ['adiós'], 'es').result).toBe('almost')
  })
  it('avisa del artículo equivocado o ausente', () => {
    expect(c('die Haus', ['das Haus'], 'de').hint).toContain('artículo')
    expect(c('Haus', ['das Haus'], 'de').result).toBe('almost')
    expect(c('house', ['the house'], 'en').result).toBe('ok')
  })
  it('tolera una letra mal, pero no en palabras cortas', () => {
    expect(c('restaurent', ['the restaurant'], 'en').result).toBe('almost')
    expect(c('his', ['her'], 'en').result).toBe('wrong')
    expect(c('no', ['yo'], 'es').result).toBe('wrong')
    expect(c('', ['yo'], 'es').result).toBe('wrong')
  })
  it('acepta la transcripción en otros alfabetos', () => {
    expect(c('nihao', ['你好'], 'zh', 'nǐ hǎo').result).toBe('ok')
    expect(c('arigatou', ['ありがとう'], 'ja', 'arigatō').result).toBe('ok')
    expect(c('こんにちは', ['こんにちは'], 'ja').result).toBe('ok')
  })
})

describe('repetición espaciada', () => {
  const now = new Date(2026, 0, 10, 12)
  it('acertar aleja el repaso y fallar lo acerca', () => {
    const a = schedule('en', 'x', undefined, 'ok', now)
    const b = schedule('en', 'x', undefined, 'wrong', now)
    expect(a.due).toBeGreaterThanOrEqual(now.getTime() + DAY - 1)
    expect(a.due).toBeGreaterThan(b.due)
    expect(b.wrong).toBe(1)
  })
  it('los intervalos crecen hasta dominar la palabra', () => {
    let c = schedule('en', 'x', undefined, 'ok', now)
    let last = 0
    for (let i = 0; i < 4; i++) {
      c = schedule('en', 'x', c, 'ok', new Date(c.due))
      expect(c.scheduledDays).toBeGreaterThan(last)
      last = c.scheduledDays
    }
    expect(status(c)).toBe('mastered')
    const fail = schedule('en', 'x', c, 'wrong', new Date(c.due))
    expect(fail.lapses).toBe(1)
    expect(fail.stability).toBeLessThan(c.stability)
  })
  it('hoy incluye todo el día', () => expect(new Date(endOfToday(now)).getHours()).toBe(23))
})

describe('racha', () => {
  const T = '2026-03-10'
  const last = (n: number, from = T) => Array.from({ length: n }, (_, i) => addDays(from, -i))
  it('cuenta días seguidos y no la pierde si hoy aún no he estudiado', () => {
    expect(computeStreak(last(3), T)).toMatchObject({ current: 3, doneToday: true })
    expect(computeStreak(last(3, addDays(T, -1)), T)).toMatchObject({ current: 3, doneToday: false })
  })
  it('se pierde al fallar un día sin protector, pero queda el récord', () => {
    expect(computeStreak(last(5, addDays(T, -2)), T)).toMatchObject({ current: 0, record: 5 })
  })
  it('7 días dan un protector que salva un día', () => {
    const days = last(7, addDays(T, -2))
    expect(computeStreak(last(7), T).freezes).toBe(1)
    expect(computeStreak(days, T)).toMatchObject({ current: 7, freezes: 0, frozen: [addDays(T, -1)] })
    expect(computeStreak([...days, T], T).current).toBe(8)
    expect(computeStreak(last(7, addDays(T, -3)), T).current).toBe(0)
  })
  it('cruza cambios de hora y de año', () => {
    expect(computeStreak(['2025-12-31', '2026-01-01'], '2026-01-01').current).toBe(2)
    expect(computeStreak(['2026-03-28', '2026-03-29', '2026-03-30'], '2026-03-30').current).toBe(3)
  })
  it('sin actividad', () => expect(computeStreak([], T)).toMatchObject({ current: 0, record: 0, doneToday: false }))
})

describe('consejos de pronunciación', () => {
  it('todos los idiomas tienen sonidos, trabalenguas y recomendaciones', () => {
    for (const l of LANGS) {
      const t = TIPS[l.code]
      expect(t?.sounds.length, l.code).toBeGreaterThanOrEqual(5)
      expect(t.media.length, l.code).toBeGreaterThanOrEqual(4)
      if (l.script) for (const w of [t.twister, ...t.sounds.flatMap((s) => s.words)]) expect(w[2], w[0]).toBeTruthy()
    }
  })
})

describe('lecciones', () => {
  it.each(packs.map((p) => [p.lang, p] as const))('todas las lecciones generan ejercicios válidos: %s', (lang, pack) => {
    for (const u of pack.units)
      u.lessons.forEach((ids, i) => {
        const exs = lessonExercises(pack, u, i, u.alphabet ? [] : pack.units.find((x) => !x.alphabet)!.items.slice(0, 3))
        expect(exs.filter((e) => e.type === 'new').length).toBe(ids.length)
        for (const e of exs) {
          if (e.type === 'choose' || e.type === 'listen') {
            expect(e.options.length).toBe(4)
            expect(e.options.filter((o) => o.id === e.item.id).length).toBe(1)
            expect(new Set(e.options.map((o) => o.text.toLowerCase())).size).toBe(4)
            expect(new Set(e.options.map((o) => o.es)).size).toBe(4)
          }
          if (e.type === 'cloze') {
            expect(e.options.length).toBe(4)
            expect(e.before + e.item.cloze + e.after).toBe(e.item.ex)
          }
          if (e.type === 'build') {
            const bank = [...e.bank]
            for (const w of e.answer) expect(bank.splice(bank.indexOf(w), 1)).toEqual([w])
            expect(checkAnswer(e.answer.join(' '), [e.text], lang).result).toBe('ok')
          }
        }
      })
  })
  it.each(packs.map((p) => [p.lang, p] as const))('las respuestas del propio contenido se dan por buenas: %s', (lang, pack) => {
    for (const it of [...pack.units.flatMap((u) => u.items), ...pack.survival.flatMap((c) => c.items)]) {
      if (it.kind === 'char') continue
      for (const t of [it.text, ...(it.alt ?? [])]) expect(checkAnswer(t, [it.text, ...(it.alt ?? [])], lang, it.tr).result).toBe('ok')
      if (it.tr) expect(checkAnswer(it.tr, [it.text], lang, it.tr).result).toBe('ok')
      expect(checkAnswer(it.es, [it.es], 'es').result).toBe('ok')
    }
  })
  it('el repaso sube la dificultad con la firmeza del recuerdo', () => {
    const item = pack.units[0].items[0]
    const card = { ...schedule('en', item.id, undefined, 'ok'), stability: 40 }
    expect(reviewExercises('en', [{ item, card }], pack.units[0].items)[0].type).toBe('write')
  })
  it('el camino avanza y respeta la prueba de nivel', () => {
    const nodes = pathNodes(pack)
    const first = pack.units[0].n
    expect(currentNode(nodes, new Set(), first)?.id).toBe(nodes[0].id)
    expect(currentNode(nodes, new Set([nodes[0].id]), first)?.id).toBe(nodes[1].id)
    expect(currentNode(nodes, new Set(), 6)?.unit.n).toBe(6)
  })
})

describe('copia de seguridad', () => {
  it('rechaza archivos que no son de Lerner', () => {
    expect(() => parseBackup('hola')).toThrow()
    expect(() => parseBackup('{"app":"otra"}')).toThrow()
    expect(() => parseBackup('null')).toThrow()
  })
})
