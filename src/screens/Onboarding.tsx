import { useEffect, useState, type ReactNode } from 'react'
import { ExerciseView } from '../components/Exercises'
import { Mascot } from '../components/Mascot'
import { useViewportHeight } from '../components/Session'
import { Bar, Button, Icon, IconButton } from '../components/ui'
import { sfx } from '../lib/audio'
import { availableLangs, loadPack } from '../lib/content'
import { addLanguage, saveSettings } from '../lib/db'
import { placementQuestions, placementSteps } from '../lib/exercises'
import { langInfo } from '../lib/languages'
import type { Pack } from '../lib/types'

const REASONS = [['✈️', 'Viajar'], ['💼', 'Trabajo'], ['🎓', 'Estudios'], ['🎭', 'Cultura'], ['🤝', 'Conocer gente']]
const GOALS = [[5, 'Suave'], [10, 'Constante'], [15, 'Serio'], [20, 'Intenso']] as const
type Step = 'hello' | 'lang' | 'reason' | 'level' | 'test' | 'placed' | 'goal'

export function Onboarding({ first, have, onDone, onCancel }: { first: boolean; have: string[]; onDone: () => void; onCancel?: () => void }) {
  const steps: Step[] = first ? ['hello', 'lang', 'reason', 'level', 'goal'] : ['lang', 'reason', 'level']
  const [step, setStep] = useState<Step>(steps[0])
  const [code, setCode] = useState<string>()
  const [pack, setPack] = useState<Pack>()
  const [reason, setReason] = useState('')
  const [start, setStart] = useState(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (code) void loadPack(code).then(setPack)
  }, [code])

  const finish = async (from: number, goal?: number) => {
    if (!code || busy) return
    setBusy(true)
    if (goal) await saveSettings({ goal })
    await addLanguage(code, reason, from)
    void navigator.storage?.persist?.().catch(() => false)
    onDone()
  }
  const afterLevel = (from: number) => {
    setStart(from)
    if (first) setStep('goal')
    else void finish(from)
  }

  if (step === 'test' && pack) return <Placement pack={pack} onDone={(u) => { setStart(u); setStep('placed') }} onExit={() => setStep('level')} />

  const shown: Step = step === 'placed' ? 'level' : step
  const at = steps.indexOf(shown)
  const prev = steps[at - 1]
  const screen = (title: string, body: ReactNode, sub?: string) => (
    <div className="flex h-full flex-col pt-[env(safe-area-inset-top)]">
      <header className="flex items-center gap-2 px-3 py-2">
        {prev || onCancel ? <IconButton name={prev ? 'back' : 'x'} label={prev ? 'Volver' : 'Cancelar'} onClick={() => (prev ? setStep(prev) : onCancel!())} /> : <span className="h-12 w-3" />}
        <Bar value={(at + 1) / (steps.length + 1)} />
        <span className="w-3" />
      </header>
      <div key={step} className="scroller flex flex-1 animate-rise flex-col px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div className="mb-5 flex items-center gap-3">
          <Mascot mood="wave" size={84} className="shrink-0" />
          <div>
            <h1 className="text-2xl leading-tight font-black">{title}</h1>
            {sub && <p className="text-base text-soft">{sub}</p>}
          </div>
        </div>
        {body}
      </div>
    </div>
  )
  const row = 'justify-start! text-left text-lg'

  switch (step) {
    case 'hello':
      return (
        <div className="flex h-full flex-col items-center px-6 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+1.25rem)] text-center">
          <div className="my-auto">
            <Mascot mood="wave" size={210} className="mx-auto animate-bob" />
            <h1 className="mt-4 text-5xl font-black text-brand-ink">Lerner</h1>
            <p className="mt-2 text-xl text-soft">Hola, soy Lerni. Cinco minutos al día y hablarás otro idioma.</p>
          </div>
          <Button className="w-full" onClick={() => setStep('lang')}>Empezar</Button>
        </div>
      )
    case 'lang':
      return screen(
        '¿Qué idioma quieres aprender?',
        <div className="grid gap-3">
          {availableLangs.filter((l) => !have.includes(l.code)).map((l) => (
            <Button key={l.code} variant="plain" className={row} onClick={() => { setPack(undefined); setCode(l.code); setStep('reason') }}>
              <span className="text-3xl">{l.flag}</span> {l.name}
            </Button>
          ))}
          {availableLangs.every((l) => have.includes(l.code)) && <p className="text-center text-soft">¡Ya los tienes todos!</p>}
        </div>,
      )
    case 'reason':
      return screen(
        '¿Para qué lo quieres?',
        <div className="grid gap-3">
          {REASONS.map(([e, r]) => <Button key={r} variant="plain" className={row} onClick={() => { setReason(r); setStep('level') }}><span className="text-3xl">{e}</span> {r}</Button>)}
        </div>,
      )
    case 'level':
      return screen(
        '¿Qué nivel tienes?',
        <div className="grid gap-3">
          <Button variant="plain" className={row} disabled={!pack} onClick={() => afterLevel(pack!.units[0].n)}><span className="text-3xl">🌱</span><span>Empiezo de cero<span className="block text-sm text-soft">Desde la primera lección</span></span></Button>
          <Button variant="plain" className={row} disabled={!pack} onClick={() => setStep('test')}><span className="text-3xl">🌿</span><span>Sé algo<span className="block text-sm text-soft">Prueba de nivel de unos 2 minutos</span></span></Button>
        </div>,
        code && langInfo(code).name,
      )
    case 'placed': {
      const unit = pack!.units.find((u) => u.n === start)
      return screen(
        '¡Prueba terminada!',
        <>
          <p className="mb-5 rounded-3xl bg-brand-soft p-5 text-xl text-brand-ink">Empezarás en la unidad {start}: <b>{unit?.emoji} {unit?.title}</b> (nivel {unit?.level}). Las anteriores quedan abiertas por si quieres repasarlas.</p>
          <div className="mt-auto grid gap-3">
            <Button onClick={() => afterLevel(start)}>Perfecto</Button>
            <Button variant="plain" onClick={() => afterLevel(pack!.units[0].n)}>Prefiero empezar de cero</Button>
          </div>
        </>,
      )
    }
    case 'goal':
      return screen(
        '¿Cuánto tiempo al día?',
        <div className="grid gap-3">
          {GOALS.map(([m, l]) => <Button key={m} variant="plain" className="justify-between! text-lg" disabled={busy} onClick={() => void finish(start, m)}><span>{m} minutos</span><span className="text-base text-soft">{l}</span></Button>)}
        </div>,
        'Podrás cambiarlo en Ajustes',
      )
    default:
      return null
  }
}

/** Prueba de nivel: sube de dificultad y para cuando dejo de acertar. */
function Placement({ pack, onDone, onExit }: { pack: Pack; onDone: (unit: number) => void; onExit: () => void }) {
  useViewportHeight()
  const [steps] = useState(() => placementSteps(pack).map((unit) => ({ unit, qs: placementQuestions(pack, unit) })))
  const [s, setS] = useState(0)
  const [q, setQ] = useState(0)
  const [hits, setHits] = useState(0)
  const [answer, setAnswer] = useState<boolean>()
  const { unit, qs } = steps[s]
  const firstReal = pack.units.find((u) => !u.alphabet)!.n

  const next = (ok: boolean) => {
    const h = hits + (ok ? 1 : 0)
    setAnswer(undefined)
    if (q + 1 < qs.length) {
      setHits(h)
      setQ(q + 1)
      return
    }
    // Con un fallo de dos, me quedo en el tramo que estaba comprobando.
    const before = s ? steps[s - 1].unit.n + 1 : firstReal
    if (h < qs.length) return onDone(h ? Math.max(firstReal, Math.min(unit.n, before + 1)) : before)
    if (s + 1 === steps.length) return onDone(unit.n)
    setHits(0)
    setQ(0)
    setS(s + 1)
  }
  return (
    <div className="fixed inset-x-0 flex flex-col bg-bg pt-[env(safe-area-inset-top)]" style={{ height: 'var(--vvh)', top: 'var(--vvt, 0px)' }}>
      <header className="flex items-center gap-2 px-3 py-2">
        <IconButton name="x" label="Salir de la prueba" onClick={onExit} />
        <Bar value={(s * 2 + q) / (steps.length * 2)} />
        <span className="w-3" />
      </header>
      <ExerciseView key={`${s}-${q}`} ex={qs[q]} lang={pack.lang} hideTr={false} done={answer !== undefined} onSubmit={(c) => {
        const ok = c.result !== 'wrong'
        sfx(ok ? 'ok' : 'wrong')
        setAnswer(ok)
      }} />
      {answer === undefined ? (
        <div className="px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"><Button variant="plain" className="w-full" onClick={() => next(false)}>No lo sé</Button></div>
      ) : (
        <div className={`absolute inset-x-0 bottom-0 animate-sheet rounded-t-[2rem] px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] ${answer ? 'bg-ok-soft text-ok-ink' : 'bg-bad-soft text-bad-ink'}`}>
          <p className="mb-3 flex items-center gap-2 text-xl font-black"><Icon name={answer ? 'check' : 'x'} /> {answer ? '¡Bien!' : 'No pasa nada'}</p>
          <Button variant={answer ? 'ok' : 'bad'} className="w-full" onClick={() => next(answer)}>Continuar</Button>
        </div>
      )}
    </div>
  )
}
