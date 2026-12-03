import Dexie, { type Table } from 'dexie'

export interface CardRow {
  lang: string
  id: string
  /** Próximo repaso (ms). */
  due: number
  stability: number
  difficulty: number
  reps: number
  lapses: number
  state: number
  scheduledDays: number
  last: number
  added: number
  wrong: number
}
export interface LessonRow { lang: string; id: string; at: number; accuracy: number }
export interface LangRow { code: string; addedAt: number; lastAt: number; reason: string; /** Primera unidad tras la prueba de nivel. */ start: number }
export interface DayRow { date: string; xp: number; seconds: number; lessons: number }
export interface ReportRow { key?: number; lang: string; itemId: string; text: string; es: string; exercise: string; comment: string; at: number }
export interface KvRow { key: string; value: unknown }

class LernerDB extends Dexie {
  cards!: Table<CardRow, [string, string]>
  lessons!: Table<LessonRow, [string, string]>
  langs!: Table<LangRow, string>
  days!: Table<DayRow, string>
  reports!: Table<ReportRow, number>
  kv!: Table<KvRow, string>
  constructor() {
    super('lerner')
    this.version(1).stores({
      cards: '[lang+id], lang, [lang+due]',
      lessons: '[lang+id], lang',
      langs: 'code',
      days: 'date',
      reports: '++key',
      kv: 'key',
    })
  }
}
export const db = new LernerDB()

export interface Settings {
  goal: number
  sounds: boolean
  rate: 'normal' | 'slow'
  voices: Record<string, string>
  hideTr: Record<string, boolean>
}
export const defaultSettings: Settings = { goal: 10, sounds: true, rate: 'normal', voices: {}, hideTr: {} }

export async function getSettings(): Promise<Settings> {
  return { ...defaultSettings, ...((await db.kv.get('settings'))?.value as Partial<Settings> | undefined) }
}
export const saveSettings = (patch: Partial<Settings>) =>
  db.transaction('rw', db.kv, async () => {
    await db.kv.put({ key: 'settings', value: { ...(await getSettings()), ...patch } })
  })

export async function addLanguage(code: string, reason: string, start: number) {
  const now = Date.now()
  await db.transaction('rw', db.langs, db.kv, async () => {
    if (!(await db.langs.get(code))) await db.langs.put({ code, addedAt: now, lastAt: now, reason, start })
    await db.kv.put({ key: 'active', value: code })
  })
}
export async function setActive(code: string) {
  await db.kv.put({ key: 'active', value: code })
  await db.langs.update(code, { lastAt: Date.now() })
}
export async function removeLanguage(code: string) {
  await db.transaction('rw', db.cards, db.lessons, db.langs, db.kv, async () => {
    await db.cards.where('lang').equals(code).delete()
    await db.lessons.where('lang').equals(code).delete()
    await db.langs.delete(code)
    const active = (await db.kv.get('active'))?.value
    if (active === code) {
      const next = await db.langs.orderBy('code').first()
      if (next) await db.kv.put({ key: 'active', value: next.code })
      else await db.kv.delete('active')
    }
  })
}

export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Suma actividad al día de hoy. */
export async function addActivity(xp: number, seconds: number, lessons: number) {
  const date = localDate()
  await db.transaction('rw', db.days, async () => {
    const d = (await db.days.get(date)) ?? { date, xp: 0, seconds: 0, lessons: 0 }
    await db.days.put({ date, xp: d.xp + xp, seconds: d.seconds + seconds, lessons: d.lessons + lessons })
  })
}

/* ---------- Copia de seguridad ---------- */
const TABLES = ['cards', 'lessons', 'langs', 'days', 'reports', 'kv'] as const
interface Backup { app: 'lerner'; version: 1; at: string; data: Record<(typeof TABLES)[number], unknown[]> }

export async function exportAll(): Promise<Backup> {
  const data = {} as Backup['data']
  for (const t of TABLES) data[t] = await db.table(t).toArray()
  return { app: 'lerner', version: 1, at: new Date().toISOString(), data }
}

const KEYS: Record<(typeof TABLES)[number], string[]> = { cards: ['lang', 'id'], lessons: ['lang', 'id'], langs: ['code'], days: ['date'], reports: ['lang'], kv: ['key'] }
export function parseBackup(text: string): Backup {
  const bad = () => new Error('Este archivo no es una copia de Lerner.')
  let b: Backup
  try {
    b = JSON.parse(text)
  } catch {
    throw bad()
  }
  if (b?.app !== 'lerner' || b.version !== 1 || !b.data) throw bad()
  for (const t of TABLES) {
    const rows = b.data[t]
    if (!Array.isArray(rows)) throw bad()
    for (const r of rows as Record<string, unknown>[]) if (!r || KEYS[t].some((k) => typeof r[k] !== 'string')) throw bad()
  }
  return b
}
/** Sustituye todo el progreso por el de la copia. Si algo falla, no cambia nada. */
export async function importAll(b: Backup) {
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      await db.table(t).clear()
      await db.table(t).bulkAdd(b.data[t])
    }
  })
}
export async function wipeAll() {
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) await db.table(t).clear()
  })
}
