/** Cálculo de la racha a partir de los días con actividad. No se guarda nada: siempre se deduce. */
export interface Streak {
  current: number
  record: number
  /** Protectores disponibles. */
  freezes: number
  /** Días perdidos que salvó un protector. */
  frozen: string[]
  doneToday: boolean
}

export const MAX_FREEZES = 2
const DAY = 86_400_000
const toN = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / DAY
const fromN = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)
export const addDays = (d: string, n: number) => fromN(toN(d) + n)

/**
 * Reglas: cada día con actividad suma 1. Cada 7 días seguidos se gana un protector (máximo 2).
 * Un día perdido gasta un protector, si lo hay, y la racha sigue (ese día no suma).
 */
export function computeStreak(activeDays: string[], today: string): Streak {
  const t = toN(today)
  const days = [...new Set(activeDays)].map(toN).filter((n) => n <= t).sort((a, b) => a - b)
  let current = 0
  let record = 0
  let freezes = 0
  let prev: number | undefined
  const frozen: string[] = []
  const gap = (from: number, to: number) => {
    const missed = to - from - 1
    if (missed <= 0) return
    if (missed <= freezes) {
      freezes -= missed
      for (let d = from + 1; d < to; d++) frozen.push(fromN(d))
    } else {
      current = 0
      freezes = 0
    }
  }
  for (const d of days) {
    if (prev !== undefined) gap(prev, d)
    current++
    record = Math.max(record, current)
    if (current % 7 === 0) freezes = Math.min(MAX_FREEZES, freezes + 1)
    prev = d
  }
  // Hoy todavía no cuenta como perdido.
  if (prev !== undefined && prev < t) gap(prev, t)
  return { current, record, freezes, frozen, doneToday: prev === t }
}
