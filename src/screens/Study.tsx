import { useEffect, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Confetti, Mascot } from '../components/Mascot'
import { Session, type SessionStats } from '../components/Session'
import { Bar, Button, Card, Foreign, Icon, IconButton, Ring } from '../components/ui'
import { useApp } from '../lib/app'
import { sfx, speak, stopSpeaking } from '../lib/audio'
import { itemMap } from '../lib/content'
import { addActivity, db, localDate, type CardRow } from '../lib/db'
import { lessonExercises, poolFor, reviewExercises, storyQuestions, type Exercise, type PathNode } from '../lib/exercises'
import { newAchievements, saveSession, streakOf, type Achievement } from '../lib/progress'
import { byPriority, endOfToday, recordOutcomes } from '../lib/srs'
import type { Item, StoryLine } from '../lib/types'

const REVIEW_SIZE = 15

/* ---------- Resultado ---------- */
interface Summary { title: string; xp: number; seconds: number; accuracy: number; words?: number }
function Result({ s, onDone }: { s: Summary; onDone: () => void }) {
  const { settings } = useApp()
  const days = useLiveQuery(() => db.days.toArray())
  const [fresh, setFresh] = useState<Achievement[]>([])
  useEffect(() => {
    sfx('win')
    void newAchievements().then(setFresh)
  }, [])
  const today = days?.find((d) => d.date === localDate())
  const min = Math.floor(s.seconds / 60)
  const stats: [string, string, string][] = [
    ['⚡', `+${s.xp}`, 'XP'],
    ['🎯', `${Math.round(s.accuracy * 100)} %`, 'precisión'],
    ['⏱️', min ? `${min} min` : `${Math.round(s.seconds)} s`, 'tiempo'],
    ...(s.words ? [['🧠', String(s.words), 'nuevas'] as [string, string, string]] : []),
  ]
  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-bg pt-[env(safe-area-inset-top)]">
      <Confetti />
      <div className="scroller flex flex-1 flex-col items-center px-5 py-6 text-center">
        <div className="my-auto w-full">
          <Mascot mood="party" size={170} className="mx-auto animate-bob" />
          <h1 className="mt-3 text-3xl font-black">{s.title}</h1>
          <div className={`mt-5 grid gap-3 ${stats.length === 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {stats.map(([e, v, l], i) => (
              <div key={l} className="animate-pop rounded-3xl border-2 border-line bg-card p-3" style={{ animationDelay: `${i * 0.1}s` }}>
                <p className="text-2xl font-black">{e} {v}</p>
                <p className="text-sm text-soft">{l}</p>
              </div>
            ))}
          </div>
          {days && (
            <div className="mt-4 flex items-center justify-center gap-4">
              <Ring value={(today?.seconds ?? 0) / 60 / settings.goal} size={58}><span className="text-xl">{(today?.seconds ?? 0) >= settings.goal * 60 ? '✅' : '🎯'}</span></Ring>
              <p className="text-left font-bold">
                🔥 Racha: {streakOf(days).current}
                <span className="block text-base text-soft">{Math.floor((today?.seconds ?? 0) / 60)} de {settings.goal} min hoy</span>
              </p>
            </div>
          )}
          {fresh.map((a) => (
            <p key={a.id} className="mt-3 animate-pop rounded-2xl bg-brand-soft p-3 font-bold text-brand-ink">{a.emoji} Logro conseguido: {a.title}</p>
          ))}
        </div>
      </div>
      <div className="px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <Button className="w-full" onClick={onDone}>Continuar</Button>
      </div>
    </div>
  )
}

const finishStats = (s: SessionStats) => {
  const accuracy = s.total ? s.right / s.total : 1
  return { accuracy, xp: s.xp + 5 + (accuracy === 1 ? 5 : 0), seconds: s.seconds }
}

/* ---------- Lección ---------- */
export function Lesson({ node }: { node: PathNode }) {
  const { pack, code, hideTr, close } = useApp()
  const [exercises, setExercises] = useState<Exercise[]>()
  const [summary, setSummary] = useState<Summary>()
  useEffect(() => {
    let live = true
    void (async () => {
      const map = itemMap(pack)
      const own = new Set(node.unit.lessons[node.index])
      const due = (await db.cards.where('[lang+due]').between([code, 0], [code, endOfToday()]).toArray()).sort(byPriority)
      const review = due.filter((c) => !own.has(c.id)).flatMap((c) => map.get(c.id) ?? []).filter((i) => i.kind !== 'char').slice(0, 3)
      if (live) setExercises(lessonExercises(pack, node.unit, node.index, review))
    })()
    return () => void (live = false)
  }, [pack, code, node])

  if (summary) return <Result s={summary} onDone={close} />
  if (!exercises) return null
  return (
    <Session
      exercises={exercises}
      lang={code}
      hideTr={hideTr}
      onExit={close}
      onFinish={async (s) => {
        const f = finishStats(s)
        const words = node.unit.lessons[node.index].length
        await saveSession({ lang: code, nodeId: node.id, outcomes: s.outcomes, ...f })
        setSummary({ title: f.accuracy === 1 ? '¡Lección perfecta!' : '¡Lección completada!', words, ...f })
      }}
    />
  )
}

/* ---------- Repaso, palabras difíciles y práctica de supervivencia ---------- */
export function Review({ mode, category }: { mode: 'due' | 'hard' | 'survival'; category?: number }) {
  const { pack, code, hideTr, close } = useApp()
  const [exercises, setExercises] = useState<Exercise[]>()
  const [summary, setSummary] = useState<Summary>()
  useEffect(() => {
    let live = true
    void (async () => {
      const map = itemMap(pack)
      const cards = await db.cards.where('lang').equals(code).toArray()
      let list: { item: Item; card?: CardRow }[]
      if (mode === 'survival') {
        // Primero las que no he visto; después, las que menos domino.
        const byId = new Map(cards.map((c) => [c.id, c]))
        list = pack.survival[category!].items
          .map((item) => ({ item, card: byId.get(item.id) }))
          .sort((a, b) => (a.card?.stability ?? 0) - (b.card?.stability ?? 0))
          .slice(0, 8)
      } else {
        const rows = mode === 'due' ? cards.filter((c) => c.due <= endOfToday()).sort(byPriority) : cards.filter((c) => c.wrong > 0).sort((a, b) => b.wrong - a.wrong || a.stability - b.stability)
        list = rows.flatMap((card) => (map.has(card.id) ? [{ item: map.get(card.id)!, card }] : [])).slice(0, REVIEW_SIZE)
      }
      const known = cards.flatMap((c) => map.get(c.id) ?? [])
      const pool = mode === 'survival' ? pack.survival.flatMap((c) => c.items) : [...known, ...pack.units.slice(0, 4).flatMap((u) => poolFor(pack, u)), ...pack.survival.flatMap((c) => c.items)]
      const unique = [...new Map(pool.map((i) => [i.id, i])).values()]
      const exs = reviewExercises(code, list, unique)
      // En supervivencia, lo nuevo se presenta antes de preguntarlo.
      const out = mode === 'survival' ? exs.flatMap((e, i): Exercise[] => (list[i].card ? [e] : [{ type: 'new', item: list[i].item }, e])) : exs
      if (live) setExercises(out)
    })()
    return () => void (live = false)
  }, [pack, code, mode, category])

  if (summary) return <Result s={summary} onDone={close} />
  if (!exercises) return null
  if (!exercises.length)
    return (
      <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-bg p-6 text-center">
        <Mascot mood="sleep" />
        <p className="text-2xl font-black">{mode === 'hard' ? 'Aún no tienes palabras difíciles' : 'No hay nada que repasar hoy'}</p>
        <Button className="w-full" onClick={close}>Volver</Button>
      </div>
    )
  return (
    <Session
      exercises={exercises}
      lang={code}
      hideTr={hideTr}
      exitText="Lo que ya has repasado queda guardado."
      onItem={(id, o) => void recordOutcomes(code, new Map([[id, o]]))}
      onExit={(s) => {
        if (s.total) void addActivity(s.xp, Math.round(s.seconds), 0)
        close()
      }}
      onFinish={async (s) => {
        const f = finishStats(s)
        await saveSession({ lang: code, ...f })
        setSummary({ title: '¡Repaso hecho!', ...f })
      }}
    />
  )
}

/* ---------- Mini-historia ---------- */
export function StoryScreen({ node }: { node: PathNode }) {
  const { code, hideTr, close } = useApp()
  const story = node.unit.story!
  const [step, setStep] = useState<'read' | number>('read')
  const [questions] = useState(() => storyQuestions(story))
  const [picked, setPicked] = useState<string>()
  const [right, setRight] = useState(0)
  const [openLine, setOpenLine] = useState<number>()
  const [playing, setPlaying] = useState<number>()
  const [start] = useState(() => Date.now())
  const [summary, setSummary] = useState<Summary>()
  const [run, setRun] = useState(0)

  // Leer toda la historia, frase a frase
  useEffect(() => {
    if (!run) return
    let on = true
    void (async () => {
      for (let i = 0; i < story.lines.length && on; i++) {
        setPlaying(i)
        await speak(story.lines[i].text, code)
        await new Promise((r) => setTimeout(r, 350))
      }
      if (on) setPlaying(undefined)
    })()
    return () => {
      on = false
      stopSpeaking()
      setPlaying(undefined)
    }
  }, [run, story, code])
  useEffect(() => () => stopSpeaking(), [])

  if (summary) return <Result s={summary} onDone={close} />
  const q = step === 'read' ? undefined : questions[step]
  const finish = async () => {
    const accuracy = right / questions.length
    const s = { xp: 10 + right * 2, seconds: Math.min(600, (Date.now() - start) / 1000), accuracy }
    await saveSession({ lang: code, nodeId: node.id, ...s })
    setSummary({ title: '¡Historia leída!', ...s })
  }
  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-bg pt-[env(safe-area-inset-top)]">
      <header className="flex items-center gap-2 px-3 py-2">
        <IconButton name="x" label="Salir" onClick={close} />
        <Bar value={step === 'read' ? 0.1 : (step + (picked ? 1 : 0)) / questions.length} color="bg-ok" />
        <span className="w-3" />
      </header>
      {!q ? (
        <>
          <div className="scroller flex-1 px-5 pb-4">
            <Foreign text={story.title} lang={code} className="text-3xl font-black" />
            <p className="mb-4 text-soft">{story.titleEs} · toca una frase para oírla y traducirla</p>
            <div className="grid gap-2.5">
              {story.lines.map((l, i) => (
                <StoryRow key={i} line={l} lang={code} hideTr={hideTr} open={openLine === i} playing={playing === i} onTap={() => {
                  setRun(0)
                  setOpenLine(openLine === i ? undefined : i)
                  void speak(l.text, code)
                }} />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-3 px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
            <Button variant="plain" quiet aria-label={playing === undefined ? 'Escuchar toda la historia' : 'Parar'} onClick={() => setRun(playing === undefined ? run + 1 : 0)}>
              <Icon name={playing === undefined ? 'play' : 'pause'} />
            </Button>
            <Button onClick={() => { setRun(0); setStep(0) }}>Ir a las preguntas</Button>
          </div>
        </>
      ) : (
        <div key={step} className="flex flex-1 animate-rise flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <h2 className="my-auto py-6 text-center text-3xl font-black">{q.q}</h2>
          <div className="grid gap-3">
            {q.options.map((o) => {
              const state = !picked ? 'bg-card border-line' : o === q.right ? 'bg-ok-soft border-ok text-ok-ink' : o === picked ? 'bg-bad-soft border-bad text-bad-ink' : 'bg-card border-line opacity-50'
              return (
                <button key={o} type="button" disabled={!!picked} className={`btn border-2 text-lg ${state}`} onClick={() => {
                  setPicked(o)
                  if (o === q.right) setRight(right + 1)
                  sfx(o === q.right ? 'ok' : 'wrong')
                }}>
                  {o}
                </button>
              )
            })}
            <Button className="mt-3" disabled={!picked} onClick={() => {
              setPicked(undefined)
              if ((step as number) + 1 < questions.length) setStep((step as number) + 1)
              else void finish()
            }}>
              Continuar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function StoryRow({ line, lang, hideTr, open, playing, onTap }: { line: StoryLine; lang: string; hideTr: boolean; open: boolean; playing: boolean; onTap: () => void }) {
  // Las palabras nuevas van subrayadas en coral.
  let parts: ReactNode[] = [line.text]
  for (const n of line.news ?? [])
    parts = parts.flatMap((p, k) => {
      if (typeof p !== 'string' || !p.includes(n.w)) return [p]
      const at = p.indexOf(n.w)
      return [p.slice(0, at), <span key={n.w + k} className="underline decoration-coral decoration-4 underline-offset-4">{n.w}</span>, p.slice(at + n.w.length)]
    })
  return (
    <button type="button" aria-expanded={open} onClick={onTap} className={`rounded-3xl border-2 p-4 text-left ${playing || open ? 'border-brand bg-brand-soft' : 'border-line bg-card'}`}>
      <span dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} className="block text-start text-xl leading-relaxed font-bold">{parts}</span>
      {line.tr && !hideTr && <span className="block text-base text-soft">{line.tr}</span>}
      {open && (
        <span className="mt-2 block text-base text-brand-ink">
          {line.es}
          {line.news?.map((n) => <span key={n.w} className="block font-bold">✨ {n.w} = {n.es}</span>)}
        </span>
      )}
    </button>
  )
}

/* ---------- Solo escuchar ---------- */
export function ListenMode() {
  const { pack, code, hideTr, close } = useApp()
  const [list, setList] = useState<Item[]>()
  const [i, setI] = useState(0)
  const [on, setOn] = useState(false)
  const [showEs, setShowEs] = useState(false)
  useEffect(() => {
    void (async () => {
      const map = itemMap(pack)
      const cards = (await db.cards.where('lang').equals(code).toArray()).sort((a, b) => a.stability - b.stability)
      const known = cards.flatMap((c) => map.get(c.id) ?? []).filter((x) => x.kind !== 'char')
      setList(known.length >= 5 ? known : pack.survival.flatMap((c) => c.items))
    })()
  }, [pack, code])

  const item = list?.[i % list.length]
  useEffect(() => {
    if (!on || !item) return
    let live = true
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    void (async () => {
      setShowEs(false)
      await speak(item.text, code)
      await wait(1800)
      if (!live) return
      setShowEs(true)
      await speak(item.es.replace(/\(.*?\)/g, ''), 'es')
      await wait(500)
      if (!live) return
      await speak(item.ex ?? item.text, code)
      await wait(1800)
      if (!live) return
      setI((n) => n + 1)
    })()
    return () => {
      live = false
      stopSpeaking()
    }
  }, [on, item, i, code])

  // Pantalla encendida y tiempo de estudio mientras suena
  useEffect(() => {
    if (!on) return
    const t0 = Date.now()
    let lock: WakeLockSentinel | undefined
    let ended = false
    navigator.wakeLock?.request('screen').then((l) => (ended ? void l.release() : (lock = l))).catch(() => {})
    return () => {
      ended = true
      void lock?.release()
      const s = Math.round((Date.now() - t0) / 1000)
      if (s >= 5) void addActivity(Math.floor(s / 30), s, 0)
    }
  }, [on])

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-bg pt-[env(safe-area-inset-top)]">
      <header className="flex items-center gap-2 px-3 py-2">
        <IconButton name="x" label="Salir" onClick={close} />
        <h1 className="text-xl font-black">Solo escuchar</h1>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <Mascot mood={on ? 'happy' : 'sleep'} size={130} className={on ? 'animate-bob' : ''} />
        {item && (
          <Card className="w-full py-8">
            <Foreign text={item.text} tr={item.tr} lang={code} hideTr={hideTr} className="text-3xl font-black" />
            <p className={`mt-3 text-xl text-brand-ink ${showEs || !on ? '' : 'invisible'}`}>{item.es}</p>
          </Card>
        )}
        <p className="text-soft">Escucha, piensa qué significa y repite en voz alta.</p>
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-3 px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <Button quiet onClick={() => setOn(!on)}><Icon name={on ? 'pause' : 'play'} /> {on ? 'Pausar' : 'Empezar'}</Button>
        <Button variant="plain" quiet aria-label="Siguiente" onClick={() => setI(i + 1)}><Icon name="next" /></Button>
      </div>
    </div>
  )
}
