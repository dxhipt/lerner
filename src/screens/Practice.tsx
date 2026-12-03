import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Mascot } from '../components/Mascot'
import { Button, Card, Foreign, Icon, Page, SpeakButton } from '../components/ui'
import { useApp, type View } from '../lib/app'
import { speak } from '../lib/audio'
import { itemMap } from '../lib/content'
import { db } from '../lib/db'
import { pathNodes } from '../lib/exercises'
import { langInfo } from '../lib/languages'
import { endOfToday, status } from '../lib/srs'
import { HABITS, TIPS, type TipWord } from '../lib/tips'

export function Practice() {
  const { open, code, pack } = useApp()
  const cards = useLiveQuery(() => db.cards.where('lang').equals(code).toArray(), [code]) ?? []
  const lessons = useLiveQuery(() => db.lessons.where('lang').equals(code).toArray(), [code]) ?? []
  const due = cards.filter((c) => c.due <= endOfToday()).length
  const hard = cards.filter((c) => c.wrong > 0).length
  const row = (emoji: string, title: string, sub: string, v: View) => (
    <button type="button" onClick={() => open(v)} className="btn justify-start! border-2 border-line bg-card py-3! text-left">
      <span className="text-4xl">{emoji}</span>
      <span className="flex-1"><span className="block text-lg font-black">{title}</span><span className="block text-sm font-semibold text-soft">{sub}</span></span>
      <Icon name="chevron" className="text-soft" />
    </button>
  )
  const abc = pack.units.find((u) => u.alphabet)
  const done = new Set(lessons.map((l) => l.id))
  const abcNodes = abc ? pathNodes(pack).filter((n) => n.unit === abc) : []
  return (
    <Page title="Práctica">
      <div className="grid gap-3">
        {row('🔁', 'Repaso de hoy', due ? `${due} ${due === 1 ? 'pendiente' : 'pendientes'}` : 'Todo al día', { name: 'review' })}
        {row('🆘', 'Supervivencia', 'Las 100 frases imprescindibles para viajar', { name: 'survival' })}
        {row('🧠', 'Mis palabras', `${cards.filter((c) => !c.id.startsWith('c-')).length} aprendidas`, { name: 'words' })}
        {row('💪', 'Palabras difíciles', hard ? `${hard} que se te ${hard === 1 ? 'resiste' : 'resisten'}` : 'Ninguna por ahora', { name: 'hard' })}
        {row('🎧', 'Solo escuchar', 'Manos libres, como un podcast', { name: 'listen' })}
        {row('👄', 'Mejorar la pronunciación', 'Sonidos difíciles, series y música', { name: 'tips' })}
      </div>
      {abc && (
        <>
          <h2 className="mt-7 mb-3 text-xl font-black">🔤 Aprende a leer</h2>
          <p className="mb-3 text-base text-soft">{abc.tip}</p>
          <div className="grid grid-cols-3 gap-3">
            {abcNodes.map((n) => {
              const chars = abc.lessons[n.index].map((id) => abc.items.find((i) => i.id === id)!.text)
              return (
                <button key={n.id} type="button" dir={langInfo(code).rtl ? 'rtl' : 'ltr'} onClick={() => open({ name: 'lesson', node: n })} className={`btn min-h-20! px-2! text-xl ${done.has(n.id) ? 'bg-ok-soft text-ok-ink [--edge:var(--color-ok)]' : 'border-2 border-line bg-card'}`}>
                  {chars.slice(0, 3).join(' ')}
                </button>
              )
            })}
          </div>
        </>
      )}
    </Page>
  )
}

export function Tips() {
  const { code, hideTr, close } = useApp()
  const t = TIPS[code]
  const name = langInfo(code).name.toLowerCase()
  const word = ([text, es, tr]: TipWord) => (
    <div key={text} className="flex items-center gap-3">
      <SpeakButton text={text} lang={code} />
      <span className="min-w-0 flex-1"><Foreign text={text} tr={tr} lang={code} hideTr={hideTr} className="text-left! text-lg font-black" trClass="text-sm" /><span className="block text-base text-soft">{es}</span></span>
      <SpeakButton slow text={text} lang={code} />
    </div>
  )
  const h2 = 'mt-7 mb-3 text-xl font-black'
  return (
    <Page title="Pronunciación" onBack={close}>
      <p className="rounded-3xl bg-brand-soft p-4 text-lg text-brand-ink">💡 {t.key}</p>

      <h2 className={h2}>👄 Sonidos difíciles en {name}</h2>
      <div className="grid gap-3">
        {t.sounds.map((x) => (
          <Card key={x.title}>
            <h3 className="text-lg font-black">{x.title}</h3>
            <p className="mt-1 mb-3 text-base text-soft">{x.how}</p>
            <div className="grid gap-2">{x.words.map(word)}</div>
          </Card>
        ))}
      </div>

      <h2 className={h2}>🌀 Trabalenguas</h2>
      <Card>
        <p className="mb-3 text-base text-soft">Primero despacio y bien. Luego, cada vez más rápido.</p>
        {word(t.twister)}
      </Card>

      <h2 className={h2}>🍿 Qué ver y escuchar en {name}</h2>
      <div className="grid gap-3">
        {t.media.map((m) => (
          <Card key={m.name} className="flex items-center gap-3">
            <span className="text-3xl">{m.emoji}</span>
            <span><span className="block text-lg font-black">{m.name}</span><span className="block text-base text-soft">{m.why}</span></span>
          </Card>
        ))}
      </div>
      <p className="mt-3 text-sm text-soft">Dónde verlas cambia según el país y la época. Comprueba que el audio esté en {name}.</p>

      <h2 className={h2}>🦜 Trucos que funcionan</h2>
      <div className="grid gap-3">
        {HABITS.map((x) => (
          <Card key={x.title}>
            <h3 className="text-lg font-black">{x.emoji} {x.title}</h3>
            <p className="mt-1 text-base text-soft">{x.text}</p>
          </Card>
        ))}
      </div>
    </Page>
  )
}

export function Survival() {
  const { pack, code, hideTr, open, close } = useApp()
  const [cat, setCat] = useState<number>()
  const c = cat === undefined ? undefined : pack.survival[cat]
  if (!c)
    return (
      <Page title="Supervivencia" onBack={close}>
        <p className="mb-4 text-soft">Lo justo para moverte, comer y pedir ayuda. Toca una frase para oírla.</p>
        <div className="grid grid-cols-2 gap-3">
          {pack.survival.map((x, i) => (
            <button key={x.title} type="button" onClick={() => setCat(i)} className="btn min-h-30! flex-col gap-1! border-2 border-line bg-card">
              <span className="text-4xl">{x.emoji}</span>{x.title}<span className="text-sm font-semibold text-soft">{x.items.length} frases</span>
            </button>
          ))}
        </div>
      </Page>
    )
  return (
    <Page title={`${c.emoji} ${c.title}`} onBack={() => setCat(undefined)} footer={<Button className="w-full" onClick={() => open({ name: 'survivalPractice', category: cat! })}>Practicar</Button>}>
      <div className="grid gap-2.5">
        {c.items.map((i) => (
          <button key={i.id} type="button" onClick={() => void speak(i.text, code)} className="flex items-center gap-3 rounded-3xl border-2 border-line bg-card p-3.5 text-left active:bg-brand-soft">
            <Icon name="sound" className="text-brand-ink" />
            <span className="min-w-0 flex-1"><Foreign text={i.text} tr={i.tr} lang={code} hideTr={hideTr} className="text-lg font-black" trClass="text-sm" /><span className="block text-base text-soft">{i.es}</span></span>
          </button>
        ))}
      </div>
    </Page>
  )
}

const FILTERS = [['all', 'Todas'], ['new', 'Nuevas'], ['learning', 'Aprendiendo'], ['mastered', 'Dominadas']] as const
const BADGE = { new: ['Nueva', 'bg-line text-soft'], learning: ['Aprendiendo', 'bg-brand-soft text-brand-ink'], mastered: ['Dominada', 'bg-ok-soft text-ok-ink'] } as const
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function Words() {
  const { pack, code, hideTr, close } = useApp()
  const [q, setQ] = useState('')
  const [f, setF] = useState<(typeof FILTERS)[number][0]>('all')
  const [openId, setOpenId] = useState<string>()
  const [limit, setLimit] = useState(60)
  const cards = useLiveQuery(() => db.cards.where('lang').equals(code).toArray(), [code])
  const rows = useMemo(() => {
    const byId = new Map(cards?.map((c) => [c.id, c]))
    const all = [...itemMap(pack).values()].filter((i) => i.kind !== 'char').map((item) => ({ item, st: status(byId.get(item.id)) }))
    const needle = plain(q.trim())
    // Sin buscar, «Todas» enseña solo lo que ya he visto.
    return all.filter(({ item, st }) => (f === 'all' ? st !== 'new' || needle : st === f) && (!needle || plain(`${item.text} ${item.tr ?? ''} ${item.es} ${item.alt?.join(' ') ?? ''}`).includes(needle)))
  }, [pack, cards, q, f])
  return (
    <Page title="Mis palabras" onBack={close}>
      <label className="sticky top-0 z-10 flex items-center gap-2 rounded-2xl border-2 border-line bg-card px-3 focus-within:border-brand">
        <Icon name="search" className="text-soft" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" aria-label="Buscar palabra" autoCapitalize="off" autoCorrect="off" className="min-h-12 w-full bg-transparent outline-none" />
      </label>
      <div className="my-3 flex gap-2 overflow-x-auto">
        {FILTERS.map(([k, l]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={`min-h-12 shrink-0 rounded-full px-4 text-base ${f === k ? 'bg-brand text-white' : 'bg-brand-soft text-brand-ink'}`}>{l}</button>)}
      </div>
      {cards && !rows.length && (
        <div className="py-10 text-center"><Mascot mood="think" size={120} className="mx-auto" /><p className="mt-3 text-lg font-bold">{q ? 'No encuentro nada así' : 'Aquí irán apareciendo tus palabras'}</p></div>
      )}
      <div className="grid gap-2">
        {rows.slice(0, limit).map(({ item, st }) => (
          <div key={item.id} className="rounded-3xl border-2 border-line bg-card p-2.5">
            <div className="flex items-center gap-3">
              <SpeakButton text={item.text} lang={code} />
              <button type="button" aria-expanded={openId === item.id} onClick={() => setOpenId(openId === item.id ? undefined : item.id)} className="min-h-12 min-w-0 flex-1 text-left">
                <Foreign text={item.text} tr={item.tr} lang={code} hideTr={hideTr} className="font-black" trClass="text-sm" />
                <span className="block text-base text-soft">{item.emoji} {item.es}</span>
              </button>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${BADGE[st][1]}`}>{BADGE[st][0]}</span>
            </div>
            {openId === item.id && item.ex && (
              <button type="button" onClick={() => void speak(item.ex!, code)} className="mt-2 w-full rounded-2xl bg-bg p-3 text-left">
                <Foreign text={item.ex} tr={item.exTr} lang={code} hideTr={hideTr} trClass="text-sm" />
                <span className="block text-base text-soft">{item.exEs}</span>
                {item.note && <span className="mt-1 block text-sm text-soft">👄 {item.note}</span>}
              </button>
            )}
          </div>
        ))}
      </div>
      {rows.length > limit && <Button variant="plain" className="mt-3 w-full" onClick={() => setLimit(limit + 100)}>Ver más ({rows.length - limit})</Button>}
    </Page>
  )
}
