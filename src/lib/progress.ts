import { addActivity, db, localDate, type CardRow, type DayRow, type LessonRow } from './db'
import { recordOutcomes, status, type Outcome } from './srs'
import { computeStreak } from './streak'
import type { Level, Pack } from './types'

/** Un día cuenta para la racha si se ha terminado algo o se ha practicado un poco. */
export const activeDays = (days: DayRow[]) => days.filter((d) => d.lessons > 0 || d.xp >= 10).map((d) => d.date)
export const streakOf = (days: DayRow[]) => computeStreak(activeDays(days), localDate())

/** Porcentaje de lecciones hechas en cada nivel. Lo saltado con la prueba de nivel cuenta como sabido. */
export function levelProgress(pack: Pack, lessons: LessonRow[], start: number): { level: Level; value: number }[] {
  const done = new Set(lessons.map((l) => l.id))
  return (['A1', 'A2', 'B1'] as const).flatMap((level) => {
    const units = pack.units.filter((u) => !u.alphabet && u.level === level)
    if (!units.length) return []
    const total = units.reduce((n, u) => n + u.lessons.length, 0)
    const got = units.reduce((n, u) => n + (u.n < start ? u.lessons.length : u.lessons.filter((_, i) => done.has(`${u.id}-${i}`)).length), 0)
    return [{ level, value: got / total }]
  })
}

/* ---------- Logros ---------- */
export interface Achievement { id: string; emoji: string; title: string; goal: number; value: number }
export function achievements(cards: CardRow[], lessons: LessonRow[], days: DayRow[], langs: number): Achievement[] {
  const words = cards.filter((c) => !c.id.startsWith('c-')).length
  const mastered = cards.filter((c) => status(c) === 'mastered').length
  const stories = lessons.filter((l) => l.id.endsWith('-s')).length
  const plain = lessons.filter((l) => !l.id.endsWith('-s'))
  const record = streakOf(days).record
  const a = (id: string, emoji: string, title: string, goal: number, value: number): Achievement => ({ id, emoji, title, goal, value })
  return [
    a('first', '🌱', 'Primera lección', 1, plain.length),
    a('story', '📖', 'Primera historia', 1, stories),
    a('streak3', '🔥', '3 días seguidos', 3, record),
    a('streak7', '🔥', '7 días seguidos', 7, record),
    a('streak30', '🏆', '30 días seguidos', 30, record),
    a('words50', '🧠', '50 palabras', 50, words),
    a('words100', '🧠', '100 palabras', 100, words),
    a('words500', '🚀', '500 palabras', 500, words),
    a('words1000', '👑', '1.000 palabras', 1000, words),
    a('mastered50', '💎', '50 dominadas', 50, mastered),
    a('perfect', '🎯', 'Lección perfecta', 1, plain.filter((l) => l.accuracy === 1).length),
    a('stories10', '📚', '10 historias', 10, stories),
    a('langs2', '🌍', 'Dos idiomas', 2, langs),
  ]
}
export const unlocked = (a: Achievement) => a.value >= a.goal

/** Logros recién conseguidos desde la última vez que se miró. */
export async function newAchievements(): Promise<Achievement[]> {
  const [cards, lessons, days, langs] = await Promise.all([db.cards.toArray(), db.lessons.toArray(), db.days.toArray(), db.langs.count()])
  const got = achievements(cards, lessons, days, langs).filter(unlocked)
  const seen = ((await db.kv.get('achieved'))?.value as string[] | undefined) ?? []
  const fresh = got.filter((a) => !seen.includes(a.id))
  if (fresh.length) await db.kv.put({ key: 'achieved', value: [...new Set([...seen, ...got.map((a) => a.id)])] })
  return fresh
}

/** Guarda una sesión terminada: todo o nada. */
export async function saveSession(o: { lang: string; nodeId?: string; accuracy: number; outcomes?: Map<string, Outcome>; xp: number; seconds: number }) {
  await db.transaction('rw', db.cards, db.lessons, db.days, db.langs, async () => {
    if (o.outcomes) await recordOutcomes(o.lang, o.outcomes)
    if (o.nodeId) {
      const prev = await db.lessons.get([o.lang, o.nodeId])
      await db.lessons.put({ lang: o.lang, id: o.nodeId, at: Date.now(), accuracy: Math.max(prev?.accuracy ?? 0, o.accuracy) })
    }
    await addActivity(o.xp, Math.round(o.seconds), 1)
    await db.langs.update(o.lang, { lastAt: Date.now() })
  })
}
