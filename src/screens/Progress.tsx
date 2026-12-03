import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Bar, Card, IconButton, Page } from '../components/ui'
import { useApp } from '../lib/app'
import { db, localDate } from '../lib/db'
import { langInfo } from '../lib/languages'
import { achievements, activeDays, levelProgress, streakOf, unlocked } from '../lib/progress'
import { status } from '../lib/srs'

const monthName = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' })

export function Progress() {
  const { pack, code, langRow, langs } = useApp()
  const data = useLiveQuery(async () => ({ cards: await db.cards.toArray(), lessons: await db.lessons.toArray(), days: await db.days.toArray() }))
  const [offset, setOffset] = useState(0)
  if (!data) return null
  const { days } = data
  const cards = data.cards.filter((c) => c.lang === code && !c.id.startsWith('c-'))
  const streak = streakOf(days)
  const byDate = new Map(days.map((d) => [d.date, d]))
  const seconds = days.reduce((n, d) => n + d.seconds, 0)
  const levels = levelProgress(pack, data.lessons.filter((l) => l.lang === code), langRow.start)
  const level = levels.find((l) => l.value < 1) ?? levels[levels.length - 1]
  const mastered = cards.filter((c) => status(c) === 'mastered').length
  const ach = achievements(data.cards, data.lessons, days, langs.length)

  // Semana actual, de lunes a domingo
  const now = new Date()
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = localDate(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i))
    return { label: 'LMXJVSD'[i], date, xp: byDate.get(date)?.xp ?? 0 }
  })
  const max = Math.max(20, ...week.map((d) => d.xp))

  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const active = new Set(activeDays(days))
  const frozen = new Set(streak.frozen)
  const tile = (e: string, v: string, l: string) => <Card className="p-3!"><p className="text-2xl font-black">{e} {v}</p><p className="text-sm text-soft">{l}</p></Card>

  return (
    <Page title="Progreso">
      <div className="grid gap-3">
        <Card>
          <p className="font-bold text-soft">{langInfo(code).name} · nivel estimado</p>
          <p className="mb-2 text-4xl font-black text-brand-ink">{level.level}</p>
          <div className="grid gap-2">
            {levels.map((l) => <div key={l.level} className="flex items-center gap-3"><span className="w-7 font-black">{l.level}</span><Bar value={l.value} className="h-3" /><span className="w-12 text-right text-sm text-soft">{Math.round(l.value * 100)} %</span></div>)}
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-3">
          {tile('🔥', String(streak.current), `racha · récord ${streak.record}`)}
          {tile('🛡️', String(streak.freezes), 'protectores de racha')}
          {tile('💎', String(mastered), `dominadas de ${cards.length}`)}
          {tile('⏱️', seconds < 3600 ? `${Math.round(seconds / 60)} min` : `${(seconds / 3600).toFixed(1).replace('.', ',')} h`, 'tiempo total')}
        </div>
        <Card>
          <h2 className="mb-3 text-lg font-black">XP esta semana: {week.reduce((n, d) => n + d.xp, 0)}</h2>
          <div className="flex h-36 items-end gap-2">
            {week.map((d) => (
              <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs" aria-label={`${d.label}: ${d.xp} XP`}>
                <span className="text-soft">{d.xp || ''}</span>
                <span className={`w-full max-w-7 rounded-t-lg ${d.date === localDate() ? 'bg-coral' : 'bg-brand'}`} style={{ height: d.xp ? `${Math.max(4, (d.xp / max) * 72)}%` : 3, opacity: d.xp ? 1 : 0.25 }} />
                <span className={d.date === localDate() ? 'font-black' : 'text-soft'}>{d.label}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <div className="mb-2 flex items-center justify-between">
            <IconButton name="back" label="Mes anterior" onClick={() => setOffset(offset - 1)} />
            <h2 className="text-lg font-black first-letter:uppercase">{monthName.format(first)}</h2>
            <IconButton name="chevron" label="Mes siguiente" className={offset ? '' : 'invisible'} onClick={() => setOffset(offset + 1)} />
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center text-sm">
            {[...'LMXJVSD'].map((d) => <span key={d} className="text-soft">{d}</span>)}
            {Array.from({ length: (first.getDay() + 6) % 7 }, (_, i) => <span key={`e${i}`} />)}
            {Array.from({ length: count }, (_, i) => {
              const date = localDate(new Date(first.getFullYear(), first.getMonth(), i + 1))
              const on = active.has(date)
              return <span key={date} aria-label={on ? `${i + 1}, estudiado` : frozen.has(date) ? `${i + 1}, protegido` : String(i + 1)} className={`grid aspect-square place-items-center rounded-full ${on ? 'bg-coral font-black text-[#3b0f08]' : frozen.has(date) ? 'bg-brand-soft' : date === localDate() ? 'ring-2 ring-brand' : 'text-soft'}`}>{frozen.has(date) ? '🛡️' : i + 1}</span>
            })}
          </div>
        </Card>
        <h2 className="mt-3 text-xl font-black">Logros</h2>
        <div className="grid grid-cols-3 gap-3">
          {ach.map((a) => (
            <div key={a.id} className={`rounded-3xl border-2 p-2.5 text-center ${unlocked(a) ? 'border-brand bg-brand-soft' : 'border-line bg-card'}`}>
              <p className={`text-4xl ${unlocked(a) ? '' : 'opacity-40 grayscale'}`}>{a.emoji}</p>
              <p className="text-sm leading-tight font-bold">{a.title}</p>
              <p className="text-xs text-soft">{unlocked(a) ? 'Conseguido' : `${a.value} de ${a.goal}`}</p>
            </div>
          ))}
        </div>
      </div>
    </Page>
  )
}
