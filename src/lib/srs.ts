import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs'
import { db, type CardRow } from './db'

/** Resultado del primer intento de un elemento en una sesión. */
export type Outcome = 'ok' | 'almost' | 'wrong'

// Sin pasos de minutos: dentro de la lección ya se repiten los fallos, y FSRS decide los días.
const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: false, enable_short_term: false, maximum_interval: 365 })
const RATING = { ok: Rating.Good, almost: Rating.Hard, wrong: Rating.Again } as const

/** Un elemento se considera dominado cuando se recordaría unas 3 semanas sin repasarlo. */
export const MASTERED_DAYS = 21
export const status = (c?: Pick<CardRow, 'stability'>): 'new' | 'learning' | 'mastered' =>
  !c ? 'new' : c.stability >= MASTERED_DAYS ? 'mastered' : 'learning'

export function schedule(lang: string, id: string, prev: CardRow | undefined, outcome: Outcome, now = new Date()): CardRow {
  const card: Card = prev
    ? {
        ...createEmptyCard(new Date(prev.added)),
        due: new Date(prev.due),
        stability: prev.stability,
        difficulty: prev.difficulty,
        reps: prev.reps,
        lapses: prev.lapses,
        state: prev.state as Card['state'],
        scheduled_days: prev.scheduledDays,
        last_review: new Date(prev.last),
      }
    : createEmptyCard(now)
  const next = scheduler.next(card, now, RATING[outcome]).card
  return {
    lang,
    id,
    due: next.due.getTime(),
    stability: next.stability,
    difficulty: next.difficulty,
    reps: next.reps,
    lapses: next.lapses,
    state: next.state,
    scheduledDays: next.scheduled_days,
    last: now.getTime(),
    added: prev?.added ?? now.getTime(),
    wrong: (prev?.wrong ?? 0) + (outcome === 'wrong' ? 1 : 0),
  }
}

/** Guarda en FSRS el resultado de varios elementos. */
export async function recordOutcomes(lang: string, outcomes: Map<string, Outcome>) {
  await db.transaction('rw', db.cards, async () => {
    for (const [id, o] of outcomes) await db.cards.put(schedule(lang, id, await db.cards.get([lang, id]), o))
  })
}

/** Fin del día de hoy: lo que toca hoy se puede repasar a cualquier hora. */
export const endOfToday = (now = new Date()) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - 1

/** Más fallados primero; después, los más atrasados. */
export const byPriority = (a: CardRow, b: CardRow) => b.wrong - a.wrong || a.due - b.due
