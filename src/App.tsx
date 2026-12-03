import { Component, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Mascot } from './components/Mascot'
import { Button, Icon, Sheet, type IconName } from './components/ui'
import { Ctx, useApp, type AppCtx, type Tab, type View } from './lib/app'
import { setAudioSettings, voicesLoaded } from './lib/audio'
import { loadPack } from './lib/content'
import { db, defaultSettings, type Settings } from './lib/db'
import { currentNode, pathNodes } from './lib/exercises'
import type { Pack } from './lib/types'
import { Home } from './screens/Home'
import { Onboarding } from './screens/Onboarding'
import { Practice, Survival, Words, Tips } from './screens/Practice'
import { Progress } from './screens/Progress'
import { Reports, SettingsScreen, useVoices, VoiceHelp } from './screens/Settings'
import { Lesson, ListenMode, Review, StoryScreen } from './screens/Study'

const TABS: [Tab, IconName, string][] = [['home', 'home', 'Inicio'], ['practice', 'dumbbell', 'Práctica'], ['progress', 'chart', 'Progreso'], ['settings', 'gear', 'Ajustes']]

export function App() {
  const base = useLiveQuery(async () => {
    const [langs, kv] = await Promise.all([db.langs.toArray(), db.kv.toArray()])
    const get = (k: string) => kv.find((r) => r.key === k)?.value
    return { langs, active: get('active') as string | undefined, settings: { ...defaultSettings, ...(get('settings') as Partial<Settings> | undefined) } }
  })
  const [pack, setPack] = useState<Pack>()
  const [tab, setTab] = useState<Tab>('home')
  const [stack, setStack] = useState<View[]>([])
  const [autoStart, setAutoStart] = useState(false)
  const code = base?.active

  useEffect(() => {
    if (base) setAudioSettings(base.settings)
  }, [base])
  useEffect(() => {
    if (!code) return setPack(undefined)
    let live = true
    void loadPack(code).then((p) => live && setPack(p))
    return () => void (live = false)
  }, [code])

  const ready = pack && pack.lang === code
  // Tras elegir idioma se entra directamente en la primera lección.
  useEffect(() => {
    if (!autoStart || !ready || !base) return
    const row = base.langs.find((l) => l.code === code)
    const node = row && currentNode(pathNodes(pack), new Set(), row.start)
    if (!node) return
    setAutoStart(false)
    setTab('home')
    setStack([{ name: 'lesson', node }])
  }, [autoStart, ready, pack, base, code])

  const ctx = useMemo<AppCtx | null>(() => {
    const langRow = base?.langs.find((l) => l.code === code)
    if (!base || !code || !pack || pack.lang !== code || !langRow) return null
    return { code, pack, langRow, langs: base.langs, settings: base.settings, hideTr: !!base.settings.hideTr[code], open: (v) => setStack((s) => [...s, v]), close: () => setStack((s) => s.slice(0, -1)) }
  }, [base, code, pack])

  if (!base) return null
  if (!base.langs.length || !code) return <Onboarding first have={[]} onDone={() => setAutoStart(true)} />
  if (!ctx || autoStart) return <div className="grid h-full place-items-center"><Mascot size={120} className="animate-bob" /></div>

  const view = stack[stack.length - 1]
  return (
    <Ctx.Provider value={ctx}>
      {view ? (
        <Overlay key={stack.length + view.name} view={view} ctx={ctx} onAdded={() => { setStack([]); setAutoStart(true) }} />
      ) : (
        <div className="flex h-full flex-col">
          <main className="min-h-0 flex-1">
            {tab === 'home' && <Home />}
            {tab === 'practice' && <Practice />}
            {tab === 'progress' && <Progress />}
            {tab === 'settings' && <SettingsScreen />}
          </main>
          <nav className="grid grid-cols-4 border-t-2 border-line bg-card pb-[env(safe-area-inset-bottom)]">
            {TABS.map(([t, icon, label]) => (
              <button key={t} type="button" aria-current={tab === t ? 'page' : undefined} onClick={() => setTab(t)} className={`flex min-h-15 flex-col items-center justify-center gap-0.5 text-xs font-bold ${tab === t ? 'text-brand-ink' : 'text-soft'}`}>
                <Icon name={icon} size={27} />{label}
              </button>
            ))}
          </nav>
        </div>
      )}
      <MissingVoice key={code} />
    </Ctx.Provider>
  )
}

function Overlay({ view, ctx, onAdded }: { view: View; ctx: AppCtx; onAdded: () => void }) {
  switch (view.name) {
    case 'lesson': return <Lesson node={view.node} />
    case 'story': return <StoryScreen node={view.node} />
    case 'review': return <Review mode="due" />
    case 'hard': return <Review mode="hard" />
    case 'survivalPractice': return <Review mode="survival" category={view.category} />
    case 'survival': return <Survival />
    case 'words': return <Words />
    case 'listen': return <ListenMode />
    case 'tips': return <Tips />
    case 'reports': return <Reports />
    case 'addLang': return <Onboarding first={false} have={ctx.langs.map((l) => l.code)} onDone={onAdded} onCancel={ctx.close} />
  }
}

/** Avisa una sola vez por idioma si el móvil no tiene voz para él. */
function MissingVoice() {
  const { code } = useApp()
  const voices = useVoices(code)
  const [show, setShow] = useState(false)
  const missing = voicesLoaded() && !voices.length
  useEffect(() => {
    if (!missing) return
    const key = `voz-${code}`
    const t = setTimeout(async () => {
      if (await db.kv.get(key)) return
      await db.kv.put({ key, value: true })
      setShow(true)
    }, 1500)
    return () => clearTimeout(t)
  }, [missing, code])
  if (!show) return null
  return (
    <Sheet title="Falta la voz" onClose={() => setShow(false)}>
      <VoiceHelp lang={code} />
      <Button className="mt-4 w-full" onClick={() => setShow(false)}>Entendido</Button>
    </Sheet>
  )
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <Mascot mood="think" />
        <p className="text-2xl font-black">Algo ha fallado</p>
        <p className="text-soft">Tu progreso está a salvo. {this.state.error.message}</p>
        <Button onClick={() => location.reload()}>Volver a abrir</Button>
      </div>
    )
  }
}
