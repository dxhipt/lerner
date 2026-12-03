import { useEffect, useRef, useState } from 'react'
import type { Check } from '../lib/answer'
import { sfx, stopSpeaking } from '../lib/audio'
import { db } from '../lib/db'
import { shuffle, type Exercise } from '../lib/exercises'
import type { Outcome } from '../lib/srs'
import { ExerciseView, solution } from './Exercises'
import { Bar, Button, Confirm, Foreign, IconButton, Sheet, SpeakButton } from './ui'

export interface SessionStats {
  xp: number
  seconds: number
  right: number
  total: number
  /** Peor resultado de cada elemento en la sesión. */
  outcomes: Map<string, Outcome>
}

const RANK = { ok: 0, almost: 1, wrong: 2 } as const
const PRAISE = ['¡Muy bien!', '¡Genial!', '¡Eso es!', '¡Perfecto!', '¡Vas lanzado!']
const CHEER = ['Casi lo tienes', 'Ahora ya la sabes', 'Se aprende así', 'A la próxima sale']
const pick = (a: string[], n: number) => a[n % a.length]

/** Ajusta la altura al espacio visible cuando sale el teclado del iPhone. */
export function useViewportHeight() {
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const set = () => {
      document.documentElement.style.setProperty('--vvh', `${vv.height}px`)
      document.documentElement.style.setProperty('--vvt', `${vv.offsetTop}px`)
    }
    set()
    vv.addEventListener('resize', set)
    vv.addEventListener('scroll', set)
    return () => {
      vv.removeEventListener('resize', set)
      vv.removeEventListener('scroll', set)
      document.documentElement.style.removeProperty('--vvh')
      document.documentElement.style.removeProperty('--vvt')
    }
  }, [])
}

export function Session({ exercises, lang, hideTr, onFinish, onExit, onItem, exitText = 'Perderás lo hecho en esta lección.' }: {
  exercises: Exercise[]
  lang: string
  hideTr: boolean
  onFinish: (s: SessionStats) => void
  onExit: (s: SessionStats) => void
  /** Aviso tras el primer intento de cada elemento (para guardar sobre la marcha). */
  onItem?: (id: string, o: Outcome) => void
  exitText?: string
}) {
  useViewportHeight()
  const [queue, setQueue] = useState(() => exercises.map((ex) => ({ ex, retry: false })))
  const [i, setI] = useState(0)
  const [res, setRes] = useState<Check>()
  const [asking, setAsking] = useState(false)
  const [reporting, setReporting] = useState(false)
  const stats = useRef<SessionStats>({ xp: 0, seconds: 0, right: 0, total: 0, outcomes: new Map() })
  const shownAt = useRef(Date.now())
  const { ex, retry } = queue[i]
  const next = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    shownAt.current = Date.now()
    return () => stopSpeaking()
  }, [i])
  useEffect(() => {
    if (res) next.current?.focus({ preventScroll: true })
  }, [res])

  // El tiempo de cada ejercicio se limita a 1 minuto por si dejo el móvil a un lado.
  const clock = () => {
    stats.current.seconds += Math.min(60, (Date.now() - shownAt.current) / 1000)
    shownAt.current = Date.now()
  }
  const finished = useRef(false)
  const advance = () => {
    if (finished.current) return
    clock()
    if (i + 1 < queue.length) {
      setRes(undefined)
      setI(i + 1)
    } else {
      // Mientras se guarda, la última pantalla se queda quieta: un segundo toque no cuenta.
      finished.current = true
      onFinish(stats.current)
    }
  }
  const submit = (c: Check) => {
    if (res) return
    if (ex.type === 'new') return advance()
    const s = stats.current
    if (!retry) {
      s.total++
      if (c.result !== 'wrong') {
        s.right++
        s.xp += 2
      }
      if (ex.type !== 'match') {
        const prev = s.outcomes.get(ex.item.id)
        if (!prev) onItem?.(ex.item.id, c.result)
        if (!prev || RANK[c.result] > RANK[prev]) s.outcomes.set(ex.item.id, c.result)
      }
    } else if (c.result !== 'wrong') s.xp += 1
    if (c.result === 'wrong') {
      const again: Exercise = 'options' in ex ? ({ ...ex, options: shuffle<unknown>(ex.options) } as Exercise) : ex.type === 'build' ? { ...ex, bank: shuffle(ex.bank) } : ex
      setQueue((q) => [...q, { ex: again, retry: true }])
    }
    sfx(c.result === 'wrong' ? 'wrong' : 'ok')
    setRes(c)
  }

  const sol = solution(ex)
  const good = res && res.result !== 'wrong'
  return (
    <div className="fixed inset-x-0 z-30 flex flex-col bg-bg pt-[env(safe-area-inset-top)]" style={{ height: 'var(--vvh)', top: 'var(--vvt, 0px)' }}>
      <header className="flex items-center gap-2 px-3 py-2">
        <IconButton name="x" label="Salir" onClick={() => (i === 0 && !res ? onExit(stats.current) : setAsking(true))} />
        <Bar value={(i + (res ? 1 : 0)) / queue.length} color="bg-ok" />
        <IconButton name="flag" label="Reportar error" size={22} onClick={() => setReporting(true)} />
      </header>
      {retry && !res && <p className="px-5 pb-1 text-sm font-bold text-coral-deep dark:text-coral">🔁 Otra oportunidad</p>}
      <ExerciseView key={i} ex={ex} lang={lang} hideTr={hideTr} done={!!res} onSubmit={submit} />

      {res && (
        <div role="status" className={`absolute inset-x-0 bottom-0 animate-sheet rounded-t-[2rem] px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] ${good ? 'bg-ok-soft text-ok-ink' : 'bg-bad-soft text-bad-ink'}`}>
          <p className="text-xl font-black">{res.hint ?? (good ? pick(PRAISE, i) : pick(CHEER, i))}</p>
          {ex.type !== 'match' && (
            <div className="my-2 flex items-center gap-3">
              <SpeakButton text={sol.text} lang={lang} className="bg-card!" />
              <div className="min-w-0 text-lg leading-snug font-bold">
                <Foreign text={sol.text} tr={sol.tr} lang={lang} hideTr={hideTr} trClass="text-base opacity-80 text-inherit!" />
                <span className="block text-base font-semibold opacity-80">{sol.es}</span>
              </div>
            </div>
          )}
          <button ref={next} type="button" onClick={advance} className={`btn mt-3 w-full text-white outline-none ${good ? 'bg-ok [--edge:var(--color-ok-deep)]' : 'bg-bad [--edge:var(--color-bad-deep)]'}`}>
            Continuar
          </button>
        </div>
      )}
      {asking && (
        <Confirm
          title="¿Lo dejamos aquí?"
          text={exitText}
          yes="Salir"
          no="Seguir aprendiendo"
          danger
          onNo={() => setAsking(false)}
          onYes={() => {
            clock()
            onExit(stats.current)
          }}
        />
      )}
      {reporting && <ReportSheet ex={ex} lang={lang} onClose={() => setReporting(false)} />}
    </div>
  )
}

const REASONS = ['La traducción está mal', 'Mi respuesta debería valer', 'El audio suena mal', 'Hay una falta', 'Otro problema']
function ReportSheet({ ex, lang, onClose }: { ex: Exercise; lang: string; onClose: () => void }) {
  const [reason, setReason] = useState(REASONS[0])
  const [comment, setComment] = useState('')
  const [sent, setSent] = useState(false)
  const s = solution(ex)
  return (
    <Sheet title="Reportar error" onClose={onClose}>
      {sent ? (
        <>
          <p className="mb-4">Guardado. Lo verás en Ajustes → Errores reportados. ¡Gracias!</p>
          <Button className="w-full" onClick={onClose}>Seguir</Button>
        </>
      ) : (
        <>
          <p className="mb-3 text-soft">{s.text} — {s.es}</p>
          <div className="mb-3 grid gap-2">
            {REASONS.map((r) => (
              <button key={r} type="button" aria-pressed={r === reason} onClick={() => setReason(r)} className={`min-h-12 rounded-2xl border-2 px-4 text-left ${r === reason ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line'}`}>
                {r}
              </button>
            ))}
          </div>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="Detalles (opcional)" aria-label="Detalles" className="mb-3 w-full rounded-2xl border-2 border-line bg-bg p-3" />
          <Button
            className="w-full"
            onClick={async () => {
              await db.reports.add({ lang, itemId: ex.item.id, text: s.text, es: s.es, exercise: ex.type, comment: [reason, comment.trim()].filter(Boolean).join(': '), at: Date.now() })
              setSent(true)
            }}
          >
            Guardar
          </Button>
        </>
      )}
    </Sheet>
  )
}
