import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Mascot } from '../components/Mascot'
import { Button, Card, Confirm, Icon, IconButton, Page, SpeakButton, Toggle } from '../components/ui'
import { useApp } from '../lib/app'
import { onVoices, speak, voicesFor } from '../lib/audio'
import { db, exportAll, importAll, localDate, parseBackup, removeLanguage, saveSettings, wipeAll } from '../lib/db'
import { langInfo } from '../lib/languages'

const Section = ({ title, children }: { title: string; children: ReactNode }) => <section className="mb-6"><h2 className="mb-2 text-lg font-black">{title}</h2><Card>{children}</Card></section>
const chip = (on: boolean) => `min-h-12 flex-1 rounded-2xl px-3 font-bold ${on ? 'bg-brand text-white' : 'bg-brand-soft text-brand-ink'}`

export function useVoices(lang: string) {
  const [, bump] = useState(0)
  useEffect(() => onVoices(() => bump((n) => n + 1)), [])
  return voicesFor(lang)
}

export function VoiceHelp({ lang }: { lang: string }) {
  return (
    <div className="rounded-2xl bg-brand-soft p-4 text-base text-brand-ink">
      <p className="mb-1 font-black">Tu móvil no tiene voz en {langInfo(lang).name.toLowerCase()}</p>
      <p>En el iPhone: Ajustes → Accesibilidad → Contenido leído → Voces → {langInfo(lang).name}. Descarga una (mejor «Mejorada» o «Premium») y vuelve a abrir Lerner.</p>
    </div>
  )
}

async function saveCopy(): Promise<string> {
  const name = `lerner-${localDate()}.json`
  const file = new File([JSON.stringify(await exportAll())], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ files: [file], title: name })
      return 'Copia lista. Guárdala en Archivos o envíatela.'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return ''
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  return `Copia guardada: ${name}`
}

type Ask = { title: string; text: string; yes: string; run: () => Promise<unknown> }

export function SettingsScreen() {
  const { settings: s, code, langs, hideTr, open } = useApp()
  const voices = useVoices(code)
  const reports = useLiveQuery(() => db.reports.count()) ?? 0
  const [ask, setAsk] = useState<Ask>()
  const [msg, setMsg] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const info = langInfo(code)
  const sample = info.code === 'en' ? 'Hello, nice to meet you' : undefined

  return (
    <Page title="Ajustes">
      {msg && <p role="status" className="mb-4 rounded-2xl bg-ok-soft p-3 text-ok-ink">{msg}</p>}
      <Section title="Objetivo diario">
        <div className="flex gap-2">{[5, 10, 15, 20].map((m) => <button key={m} type="button" aria-pressed={s.goal === m} onClick={() => void saveSettings({ goal: m })} className={chip(s.goal === m)}>{m}<span className="block text-xs font-semibold">min</span></button>)}</div>
      </Section>

      <Section title={`Audio en ${info.name.toLowerCase()}`}>
        {voices.length ? (
          <label className="block">
            <span className="mb-1 block font-bold">Voz</span>
            <span className="flex items-center gap-2">
              <select
                value={s.voices[code] ?? ''}
                onChange={(e) => {
                  const v = e.target.value
                  void saveSettings({ voices: { ...s.voices, [code]: v } })
                }}
                className="min-h-12 w-full min-w-0 rounded-2xl border-2 border-line bg-bg px-3"
              >
                <option value="">La mejor disponible</option>
                {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
              </select>
              <SampleButton code={code} text={sample} />
            </span>
          </label>
        ) : <VoiceHelp lang={code} />}
        <p className="mt-4 mb-1 font-bold">Velocidad</p>
        <div className="flex gap-2">
          {(['normal', 'slow'] as const).map((r) => <button key={r} type="button" aria-pressed={s.rate === r} onClick={() => void saveSettings({ rate: r })} className={chip(s.rate === r)}>{r === 'normal' ? 'Normal' : '🐢 Lenta'}</button>)}
        </div>
        <div className="mt-3 divide-y-2 divide-line">
          <Toggle label="Sonidos de acierto y fallo" on={s.sounds} onChange={(v) => void saveSettings({ sounds: v })} />
          {info.script && <Toggle label={`Mostrar ${info.translitName}`} hint="Ocúltala cuando ya sepas leer" on={!hideTr} onChange={(v) => void saveSettings({ hideTr: { ...s.hideTr, [code]: !v } })} />}
        </div>
      </Section>

      <Section title="Mis idiomas">
        {langs.map((l) => (
          <div key={l.code} className="flex min-h-14 items-center gap-3">
            <span className="text-3xl">{langInfo(l.code).flag}</span><span className="flex-1 font-bold">{langInfo(l.code).name}</span>
            <IconButton name="trash" label={`Quitar ${langInfo(l.code).name}`} onClick={() => setAsk({ title: `¿Quitar ${langInfo(l.code).name.toLowerCase()}?`, text: 'Se borrará su progreso y no se puede deshacer. La racha y los otros idiomas no cambian.', yes: 'Quitar idioma', run: () => removeLanguage(l.code) })} />
          </div>
        ))}
        <Button variant="soft" className="mt-2 w-full" onClick={() => open({ name: 'addLang' })}><Icon name="plus" /> Añadir idioma</Button>
      </Section>

      <Section title="Tu progreso">
        <p className="mb-3 text-base text-soft">Está solo en este móvil. Guarda una copia de vez en cuando.</p>
        <div className="grid gap-2">
          <Button variant="plain" onClick={() => void saveCopy().then(setMsg)}>Exportar copia</Button>
          <Button variant="plain" onClick={() => file.current?.click()}>Importar copia</Button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            aria-label="Archivo de copia"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try {
                const b = parseBackup(await f.text())
                setAsk({ title: '¿Importar esta copia?', text: `Es del ${new Date(b.at).toLocaleDateString('es')}. Sustituirá todo el progreso que hay ahora en este móvil.`, yes: 'Importar', run: () => importAll(b).then(() => setMsg('Progreso importado.')) })
              } catch (err) {
                setMsg((err as Error).message)
              }
            }}
          />
          <Button variant="plain" onClick={() => open({ name: 'reports' })}>Errores reportados ({reports})</Button>
          <Button variant="plain" className="text-bad-ink" onClick={() => setAsk({ title: '¿Borrar todo?', text: 'Se borran todos los idiomas, la racha y los ajustes. No se puede deshacer. Si dudas, exporta antes una copia.', yes: 'Borrar todo', run: wipeAll })}>Borrar progreso</Button>
        </div>
      </Section>
      {ask && (
        <Confirm title={ask.title} text={ask.text} yes={ask.yes} danger onNo={() => setAsk(undefined)} onYes={() => {
          const { run } = ask
          setAsk(undefined)
          run().catch((e: Error) => setMsg(`No se ha podido completar: ${e.message}`))
        }} />
      )}
    </Page>
  )
}

function SampleButton({ code, text }: { code: string; text?: string }) {
  const { pack } = useApp()
  return <SpeakButton text={text ?? pack.survival[6].items[2].text} lang={code} />
}

export function Reports() {
  const { close } = useApp()
  const list = useLiveQuery(() => db.reports.reverse().toArray())
  const [copied, setCopied] = useState('')
  const text = (list ?? []).map((r) => `[${r.lang}] ${r.itemId} (${r.exercise})\n  ${r.text} — ${r.es}\n  ${r.comment}`).join('\n\n')
  return (
    <Page title="Errores reportados" onBack={close} footer={list?.length ? (
      <Button className="w-full" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied('¡Copiado!'), () => setCopied('No se ha podido copiar'))}>{copied || 'Copiar todo'}</Button>
    ) : undefined}>
      {list && !list.length && <div className="py-10 text-center"><Mascot mood="happy" size={120} className="mx-auto" /><p className="mt-3 text-lg font-bold">No has reportado nada</p><p className="text-soft">Usa la banderita de los ejercicios si ves un error.</p></div>}
      <div className="grid gap-3">
        {list?.map((r) => (
          <Card key={r.key} className="flex items-center gap-2">
            <button type="button" onClick={() => void speak(r.text, r.lang)} className="min-w-0 flex-1 text-left"><span className="block font-black">{langInfo(r.lang).flag} {r.text}</span><span className="block text-base text-soft">{r.es}</span><span className="block text-base">{r.comment}</span></button>
            <IconButton name="trash" label="Borrar" onClick={() => void db.reports.delete(r.key!)} />
          </Card>
        ))}
      </div>
    </Page>
  )
}
