import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Mascot } from '../components/Mascot'
import { Button, Icon, Ring, Sheet } from '../components/ui'
import { useApp } from '../lib/app'
import { db, localDate, setActive } from '../lib/db'
import { currentNode, pathNodes, type PathNode } from '../lib/exercises'
import { langInfo } from '../lib/languages'
import { streakOf } from '../lib/progress'
import { endOfToday } from '../lib/srs'
import type { Unit } from '../lib/types'

const ZIGZAG = [0, 46, 70, 46, 0, -46, -70, -46]

export function LangList({ onPick }: { onPick?: () => void }) {
  const { langs, code, open } = useApp()
  return (
    <div className="grid gap-3">
      {langs.map((l) => (
        <Button key={l.code} variant={l.code === code ? 'soft' : 'plain'} className="justify-start! text-lg" onClick={() => void setActive(l.code).then(onPick)}>
          <span className="text-3xl">{langInfo(l.code).flag}</span> {langInfo(l.code).name}
          {l.code === code && <Icon name="check" className="ml-auto" />}
        </Button>
      ))}
      <Button variant="plain" className="justify-start! text-lg" onClick={() => open({ name: 'addLang' })}><Icon name="plus" /> Añadir otro idioma</Button>
    </div>
  )
}

export function Home() {
  const { pack, code, langRow, settings, open } = useApp()
  const [picking, setPicking] = useState(false)
  const [tip, setTip] = useState<Unit>()
  const [streakOpen, setStreakOpen] = useState(false)
  const lessons = useLiveQuery(() => db.lessons.where('lang').equals(code).toArray(), [code])
  const days = useLiveQuery(() => db.days.toArray())
  const due = useLiveQuery(() => db.cards.where('[lang+due]').between([code, 0], [code, endOfToday()]).count(), [code])
  const nodes = useMemo(() => pathNodes(pack), [pack])
  const done = useMemo(() => new Set(lessons?.map((l) => l.id)), [lessons])
  const current = lessons && currentNode(nodes, done, langRow.start)
  const currentIdx = current ? nodes.indexOf(current) : nodes.length
  const here = useRef<HTMLButtonElement>(null)
  const ready = !!lessons
  useEffect(() => {
    if (ready) here.current?.scrollIntoView({ block: 'center' })
  }, [ready, code, current?.id])

  if (!lessons || !days) return null
  const streak = streakOf(days)
  const today = days.find((d) => d.date === localDate())
  const start = (n: PathNode) => open({ name: n.kind, node: n })
  const info = langInfo(code)

  return (
    <div className="flex h-full flex-col pt-[env(safe-area-inset-top)]">
      <header className="flex items-center justify-between gap-2 border-b-2 border-line px-4 py-2">
        <button type="button" aria-label={`Idioma: ${info.name}. Cambiar`} onClick={() => setPicking(true)} className="flex min-h-12 items-center gap-2 rounded-2xl px-2 text-lg font-black active:bg-brand-soft">
          <span className="text-3xl">{info.flag}</span> {info.name} <Icon name="chevron" size={18} className="rotate-90 text-soft" />
        </button>
        <div className="flex items-center gap-3">
          <button type="button" aria-label={`Racha de ${streak.current} días`} onClick={() => setStreakOpen(true)} className={`min-h-12 px-1 text-lg font-black ${streak.doneToday ? '' : 'opacity-60 grayscale'}`}>🔥 {streak.current}</button>
          <Ring value={(today?.seconds ?? 0) / 60 / settings.goal} size={50}><span className="text-xs font-black" aria-label={`${today?.xp ?? 0} XP hoy`}>{today?.xp ?? 0}<span className="block text-center text-[9px] leading-none text-soft">XP</span></span></Ring>
        </div>
      </header>

      <div className="scroller flex-1 px-5 pt-4 pb-6">
        {pack.units.map((u) => {
          const unitNodes = nodes.filter((n) => n.unit === u)
          const isFirstOfLevel = !u.alphabet && pack.units.find((x) => !x.alphabet && x.level === u.level) === u
          return (
            <section key={u.id} aria-label={u.title}>
              {isFirstOfLevel && <p className="my-5 flex items-center gap-3 font-black text-soft before:h-0.5 before:flex-1 before:bg-line after:h-0.5 after:flex-1 after:bg-line">Nivel {u.level}</p>}
              <button type="button" onClick={() => setTip(u)} className="btn w-full justify-between! bg-brand text-left text-white [--edge:var(--color-brand-deep)]">
                <span>
                  <span className="block text-sm opacity-85">{u.alphabet ? 'Antes de empezar' : `Unidad ${u.n}`}</span>
                  <span className="block text-xl font-black">{u.emoji} {u.title}</span>
                </span>
                <span className="grid place-items-center text-xs font-bold"><Icon name="bulb" />Consejo</span>
              </button>
              <div className="flex flex-col items-center gap-4 py-6">
                {unitNodes.map((n) => {
                  const idx = nodes.indexOf(n)
                  const isDone = done.has(n.id)
                  const isCurrent = n === current
                  const locked = !isDone && idx > currentIdx
                  const skipped = !isDone && n.unit.n < langRow.start
                  return (
                    <div key={n.id} className="relative" style={{ transform: `translateX(${ZIGZAG[idx % 8]}px)` }}>
                      {isCurrent && <span className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 animate-bob rounded-xl border-2 border-line bg-card px-3 py-1 text-sm font-black whitespace-nowrap text-brand-ink">{n.kind === 'story' ? 'Historia' : 'Sigue aquí'}</span>}
                      <button
                        ref={isCurrent ? here : undefined}
                        type="button"
                        disabled={locked}
                        aria-label={`${n.kind === 'story' ? 'Mini-historia' : `Lección ${n.index + 1}`} de ${u.title}${isDone ? ', hecha' : locked ? ', bloqueada' : ''}`}
                        onClick={() => start(n)}
                        className={`btn size-19 rounded-full! p-0! ${isCurrent ? 'bg-coral text-[#3b0f08] ring-4 ring-coral/30 [--edge:var(--color-coral-deep)]' : isDone ? 'bg-ok text-white [--edge:var(--color-ok-deep)]' : locked ? 'bg-line text-soft [--edge:transparent]' : 'bg-brand-soft text-brand-ink [--edge:var(--color-line)]'}`}
                      >
                        <Icon name={n.kind === 'story' ? 'book' : isDone ? 'check' : locked ? 'lock' : skipped ? 'repeat' : 'star'} size={34} fill={n.kind === 'lesson' && !isDone && !locked && !skipped} />
                      </button>
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}
        {!current && (
          <div className="py-8 text-center">
            <Mascot mood="party" className="mx-auto" />
            <p className="text-2xl font-black">¡Has terminado el curso!</p>
            <p className="text-soft">Sigue con el repaso diario para no olvidar nada.</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-[auto_1fr] gap-3 border-t-2 border-line px-5 pt-3 pb-2">
        <Button variant={due ? 'coral' : 'plain'} onClick={() => open({ name: 'review' })} aria-label={`Repaso: ${due ?? 0} ${due === 1 ? 'pendiente' : 'pendientes'}`}>
          <Icon name="repeat" /> Repaso {!!due && <span className="rounded-full bg-white px-2 text-sm text-[#8c2415]">{due}</span>}
        </Button>
        <Button disabled={!current} onClick={() => current && start(current)}>Continuar</Button>
      </div>

      {picking && <Sheet title="Mis idiomas" onClose={() => setPicking(false)}><LangList onPick={() => setPicking(false)} /></Sheet>}
      {tip && (
        <Sheet title={`${tip.emoji} ${tip.title}`} onClose={() => setTip(undefined)}>
          <p className="mb-4 rounded-2xl bg-brand-soft p-4 text-lg text-brand-ink">💡 {tip.tip}</p>
          <p className="mb-4 text-soft">{tip.items.length} {tip.alphabet ? 'letras y sonidos' : 'palabras y frases'} en {tip.lessons.length} lecciones.</p>
          {tip.alphabet && langRow.start === 0 && (
            <Button variant="plain" className="mb-3 w-full" onClick={() => void db.langs.update(code, { start: 1 }).then(() => setTip(undefined))}>Ya sé leer: saltar</Button>
          )}
          <Button className="w-full" onClick={() => setTip(undefined)}>Entendido</Button>
        </Sheet>
      )}
      {streakOpen && (
        <Sheet title={`🔥 ${streak.current} ${streak.current === 1 ? 'día' : 'días'} de racha`} onClose={() => setStreakOpen(false)}>
          <p className="mb-2">{streak.doneToday ? '¡Hoy ya has cumplido!' : 'Con una lección corta hoy, la racha crece.'}</p>
          <p className="mb-5 text-soft">🛡️ Protectores: {streak.freezes}. Ganas uno cada 7 días seguidos y salva un día que no puedas estudiar.</p>
          <Button className="w-full" onClick={() => setStreakOpen(false)}>Vale</Button>
        </Sheet>
      )}
    </div>
  )
}
