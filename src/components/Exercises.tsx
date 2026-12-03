import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { canRecognize, listen, sfx, speak, stopSpeaking } from '../lib/audio'
import { checkAnswer, normalize, spokenMatches, type Check } from '../lib/answer'
import { shuffle, type Exercise } from '../lib/exercises'
import { langInfo } from '../lib/languages'
import type { Item } from '../lib/types'
import { Button, Foreign, Icon, SpeakButton } from './ui'

export interface ExProps<T extends Exercise['type'] = Exercise['type']> {
  ex: Extract<Exercise, { type: T }>
  lang: string
  hideTr: boolean
  /** Ya se ha respondido: solo se muestra. */
  done: boolean
  onSubmit: (c: Check) => void
}

const GENDER = { m: 'masculino', f: 'femenino', n: 'neutro', c: 'común (de)' } as const
const toEsAccepted = (i: Item) => [i.es, ...(i.esAlt ?? [])]
const accepted = (i: Item) => [i.text, ...(i.alt ?? [])]

function Frame({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 animate-rise flex-col">
      <h2 className="px-5 pb-2 text-[1.35rem] leading-tight font-black">{title}</h2>
      <div className="scroller flex min-h-0 flex-1 flex-col px-5 pb-4">{children}</div>
      <div className="px-5 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">{action}</div>
    </div>
  )
}

/** Reproduce el texto al entrar en el ejercicio. */
function useAutoSpeak(text: string, lang: string, on = true) {
  useEffect(() => {
    if (!on) return
    const t = setTimeout(() => void speak(text, lang), 250)
    return () => {
      clearTimeout(t)
      stopSpeaking()
    }
  }, [text, lang, on])
}

/* ---------- Tarjeta nueva ---------- */
function NewCard({ ex: { item }, lang, hideTr, onSubmit }: ExProps<'new'>) {
  useAutoSpeak(item.text, lang)
  const char = item.kind === 'char'
  return (
    <Frame title={char ? 'Letra nueva' : item.kind === 'phrase' ? 'Frase nueva' : 'Palabra nueva'} action={<Button className="w-full" onClick={() => onSubmit({ result: 'ok' })}>Lo tengo</Button>}>
      <div className="my-auto flex flex-col items-center gap-4 rounded-[2rem] border-2 border-line bg-card p-6 text-center">
        {item.emoji && <span className="text-7xl leading-none">{item.emoji}</span>}
        <Foreign text={item.text} tr={item.tr} lang={lang} hideTr={hideTr} className={char ? 'text-8xl leading-tight font-black' : 'text-4xl font-black'} trClass="text-xl mt-1" />
        <SpeakButton text={item.text} lang={lang} />
        <p className="text-2xl font-bold text-brand-ink">{char ? `Suena «${item.es}»` : item.es}</p>
        {item.gender && <p className="rounded-full bg-brand-soft px-3 py-1 text-sm text-brand-ink">{GENDER[item.gender]}</p>}
        {item.alt && <p className="text-base text-soft">También: {item.alt.join(', ')}</p>}
        {item.ex && (
          <button type="button" onClick={() => void speak(item.ex!, lang)} className="w-full rounded-2xl bg-bg p-3">
            <Foreign text={item.ex} tr={item.exTr} lang={lang} hideTr={hideTr && !char} className="text-xl font-bold" />
            {item.exEs && <span className="mt-1 block text-base text-soft">{item.exEs}</span>}
          </button>
        )}
        {item.note && <p className="text-base text-soft">👄 {item.note}</p>}
      </div>
    </Frame>
  )
}

/* ---------- Opciones ---------- */
type OptState = 'idle' | 'right' | 'wrong' | 'dim'
const OPT = {
  idle: 'bg-card border-line [--edge:var(--color-line)]',
  right: 'bg-ok-soft border-ok text-ok-ink [--edge:var(--color-ok)]',
  wrong: 'bg-bad-soft border-bad text-bad-ink [--edge:var(--color-bad)] animate-shake',
  dim: 'bg-card border-line opacity-50 [--edge:transparent]',
}
function OptionList<T>({ options, keyOf, isRight, done, render, onPick }: { options: T[]; keyOf: (o: T) => string; isRight: (o: T) => boolean; done: boolean; render: (o: T) => ReactNode; onPick: (o: T) => void }) {
  const [picked, setPicked] = useState<string>()
  return (
    <div className="mt-auto grid gap-2.5">
      {options.map((o) => {
        const k = keyOf(o)
        const state: OptState = !done ? 'idle' : isRight(o) ? 'right' : k === picked ? 'wrong' : 'dim'
        return (
          <button
            key={k}
            type="button"
            disabled={done}
            onClick={() => {
              setPicked(k)
              onPick(o)
            }}
            className={`btn border-2 text-center text-lg ${OPT[state]}`}
          >
            {render(o)}
          </button>
        )
      })}
    </div>
  )
}

function Choose({ ex: { item, dir, options }, lang, hideTr, done, onSubmit }: ExProps<'choose'>) {
  const toEs = dir === 'toEs'
  const char = item.kind === 'char'
  useAutoSpeak(item.text, lang, toEs)
  return (
    <Frame title={toEs ? (char ? '¿Cómo suena?' : '¿Qué significa?') : char ? '¿Qué letra es?' : `¿Cómo se dice en ${langInfo(lang).name.toLowerCase()}?`}>
      <div className="my-auto flex items-center justify-center gap-4 py-5 text-center">
        {toEs ? (
          <>
            <SpeakButton text={item.text} lang={lang} />
            <Foreign text={item.text} tr={char ? undefined : item.tr} lang={lang} hideTr={hideTr} className={char ? 'text-8xl font-black' : 'text-3xl font-black'} />
          </>
        ) : (
          <p className="text-3xl font-black">
            {item.emoji && <span className="mb-2 block text-6xl">{item.emoji}</span>}
            {char ? `«${item.es}»` : item.es}
          </p>
        )}
      </div>
      <OptionList
        options={options}
        keyOf={(o) => o.id}
        isRight={(o) => o.id === item.id}
        done={done}
        render={(o) => (toEs ? o.es : <Foreign text={o.text} tr={char ? undefined : o.tr} lang={lang} hideTr={hideTr} className={char ? 'text-3xl' : ''} trClass="text-sm" />)}
        onPick={(o) => {
          if (!toEs) void speak(o.text, lang)
          onSubmit({ result: o.id === item.id ? 'ok' : 'wrong' })
        }}
      />
    </Frame>
  )
}

function Listen({ ex: { item, options }, lang, hideTr, done, onSubmit }: ExProps<'listen'>) {
  useAutoSpeak(item.text, lang)
  const char = item.kind === 'char'
  return (
    <Frame title="¿Qué has oído?">
      <div className="my-auto flex items-center justify-center gap-4 py-5">
        <SpeakButton big text={item.text} lang={lang} />
        <SpeakButton slow text={item.text} lang={lang} />
      </div>
      <OptionList
        options={options}
        keyOf={(o) => o.id}
        isRight={(o) => o.id === item.id}
        done={done}
        render={(o) => <Foreign text={o.text} tr={char ? undefined : o.tr} lang={lang} hideTr={hideTr} className={char ? 'text-3xl' : ''} trClass="text-sm" />}
        onPick={(o) => onSubmit({ result: o.id === item.id ? 'ok' : 'wrong' })}
      />
    </Frame>
  )
}

function Cloze({ ex: { item, before, after, options }, lang, hideTr, done, onSubmit }: ExProps<'cloze'>) {
  return (
    <Frame title="Completa la frase">
      <div className="my-auto py-5 text-center">
        <p lang={langInfo(lang).speech} dir={langInfo(lang).rtl ? 'rtl' : 'ltr'} className="text-3xl leading-relaxed font-black">
          {before}
          <span className={`mx-1 inline-block min-w-20 border-b-4 ${done ? 'border-ok text-ok-ink' : 'border-brand text-transparent'}`}>{done ? item.cloze : '___'}</span>
          {after}
        </p>
        {done && item.exTr && !hideTr && <p className="text-soft">{item.exTr}</p>}
        <p className="mt-3 text-lg text-soft">{item.exEs}</p>
      </div>
      <OptionList
        options={options}
        keyOf={(o) => o}
        isRight={(o) => o === item.cloze}
        done={done}
        render={(o) => <Foreign text={o} lang={lang} />}
        onPick={(o) => {
          void speak(item.ex!, lang)
          onSubmit({ result: o === item.cloze ? 'ok' : 'wrong' })
        }}
      />
    </Frame>
  )
}

/* ---------- Formar la frase ---------- */
function Build({ ex, lang, done, onSubmit }: ExProps<'build'>) {
  const [picked, setPicked] = useState<number[]>([])
  const dir = langInfo(lang).rtl ? 'rtl' : 'ltr'
  const tile = 'btn min-h-12! rounded-xl! border-2 border-line bg-card px-3.5! py-1.5! text-lg'
  const submit = () => {
    const squash = (s: string) => normalize(s).replace(/ /g, '')
    const me = squash(picked.map((i) => ex.bank[i]).join(' '))
    const ok = [ex.text, ...(ex.text === ex.item.text ? (ex.item.alt ?? []) : [])].some((t) => squash(t) === me)
    void speak(ex.text, lang)
    onSubmit({ result: ok ? 'ok' : 'wrong' })
  }
  return (
    <Frame title="Forma la frase" action={<Button className="w-full" disabled={!picked.length || done} quiet onClick={submit}>Comprobar</Button>}>
      <p className="py-3 text-2xl font-bold">{ex.es}</p>
      <div dir={dir} aria-label="Tu frase" className="flex min-h-34 flex-wrap content-start gap-2 rounded-3xl border-2 border-dashed border-line p-3">
        {picked.map((i) => (
          <button key={i} type="button" disabled={done} onClick={() => setPicked(picked.filter((x) => x !== i))} className={`${tile} animate-pop`}>
            {ex.bank[i]}
          </button>
        ))}
      </div>
      <div dir={dir} aria-label="Palabras" className="mt-auto flex flex-wrap justify-center gap-2 pt-5">
        {ex.bank.map((w, i) =>
          picked.includes(i) ? (
            <span key={i} className={`${tile} opacity-25`} aria-hidden>
              <span className="invisible">{w}</span>
            </span>
          ) : (
            <button
              key={i}
              type="button"
              disabled={done}
              onClick={() => {
                void speak(w, lang)
                setPicked([...picked, i])
              }}
              className={tile}
            >
              {w}
            </button>
          ),
        )}
      </div>
    </Frame>
  )
}

/* ---------- Unir parejas ---------- */
const MATCH_SECONDS = 40
function Match({ ex: { items }, lang, hideTr, done, onSubmit }: ExProps<'match'>) {
  const left = useMemo(() => shuffle(items), [items])
  const right = useMemo(() => shuffle(items), [items])
  const [sel, setSel] = useState<{ side: 'l' | 'r'; id: string }>()
  const [ok, setOk] = useState<string[]>([])
  const [bad, setBad] = useState<string[]>([])
  const [start] = useState(() => Date.now())
  const tap = (side: 'l' | 'r', i: Item) => {
    if (side === 'l') void speak(i.text, lang)
    if (!sel || sel.side === side) return setSel({ side, id: i.id })
    setSel(undefined)
    if (sel.id === i.id) {
      const next = [...ok, i.id]
      setOk(next)
      if (next.length === items.length) onSubmit({ result: 'ok', hint: Date.now() - start < MATCH_SECONDS * 1000 ? '¡Todas a tiempo! ⚡' : undefined })
      else sfx('ok')
    } else {
      sfx('wrong')
      setBad([sel.id + sel.side, i.id + side])
      setTimeout(() => setBad([]), 400)
    }
  }
  const cell = (side: 'l' | 'r', i: Item) => {
    const isOk = ok.includes(i.id)
    const cls = bad.includes(i.id + side) ? OPT.wrong : isOk ? `${OPT.right} opacity-45` : sel?.side === side && sel.id === i.id ? 'bg-brand-soft border-brand [--edge:var(--color-brand)]' : OPT.idle
    return (
      <button key={i.id} type="button" disabled={isOk || done} onClick={() => tap(side, i)} className={`btn min-h-16! border-2 px-2! text-center text-base leading-tight ${cls}`}>
        {side === 'l' ? <Foreign text={i.text} tr={i.kind === 'char' ? undefined : i.tr} lang={lang} hideTr={hideTr} className={i.kind === 'char' ? 'text-3xl' : ''} trClass="text-xs" /> : i.es}
      </button>
    )
  }
  return (
    <Frame title="Une las parejas">
      <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full origin-left rounded-full bg-coral" style={{ animation: done ? 'none' : `shrink ${MATCH_SECONDS}s linear both` }} />
        <style>{'@keyframes shrink{to{transform:scaleX(0)}}'}</style>
      </div>
      <div className="my-auto grid grid-cols-2 gap-3 pt-4">
        <div className="grid gap-3">{left.map((i) => cell('l', i))}</div>
        <div className="grid gap-3">{right.map((i) => cell('r', i))}</div>
      </div>
    </Frame>
  )
}

/* ---------- Escribir ---------- */
function TextEntry({ title, lang, children, done, check, onSubmit, placeholder }: { title: string; lang: string; children: ReactNode; done: boolean; check: (v: string) => Check; onSubmit: (c: Check) => void; placeholder: string }) {
  const [v, setV] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const submit = () => {
    if (!v.trim() || done) return
    ref.current?.blur()
    onSubmit(check(v))
  }
  return (
    <Frame title={title} action={<Button className="w-full" disabled={!v.trim() || done} quiet onClick={submit}>Comprobar</Button>}>
      <div className="my-auto flex flex-col items-center gap-5 py-4">
        {children}
        <input
          ref={ref}
          value={v}
          readOnly={done}
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => {
            // 229: Intro que solo confirma un carácter japonés, chino o coreano (Safari no marca isComposing).
            if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return
            e.preventDefault() // si no, la misma pulsación activaría «Continuar»
            submit()
          }}
          lang={lang === 'es' ? 'es' : langInfo(lang).speech}
          dir="auto"
          aria-label={placeholder}
          placeholder={placeholder}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          className="min-h-14 w-full rounded-2xl border-2 border-line bg-card px-4 text-xl font-bold outline-none placeholder:text-soft focus:border-brand"
        />
      </div>
    </Frame>
  )
}

function Write({ ex: { item, dir }, lang, hideTr, done, onSubmit }: ExProps<'write'>) {
  const toEs = dir === 'toEs'
  const char = item.kind === 'char'
  const info = langInfo(lang)
  useAutoSpeak(item.text, lang, toEs && !char)
  return (
    <TextEntry
      title={char ? 'Escribe cómo suena' : toEs ? 'Escríbelo en español' : `Escríbelo en ${info.name.toLowerCase()}`}
      lang={toEs ? 'es' : lang}
      done={done}
      placeholder={char ? 'En letras latinas' : toEs ? 'En español' : info.script ? `En ${info.name.toLowerCase()} o en ${info.translitName}` : `En ${info.name.toLowerCase()}`}
      check={(v) => (char ? checkChar(v, item) : toEs ? checkAnswer(v, toEsAccepted(item), 'es') : checkAnswer(v, accepted(item), lang, item.tr))}
      onSubmit={(c) => {
        if (!toEs || char) void speak(item.text, lang)
        onSubmit(c)
      }}
    >
      {toEs ? (
        <Foreign text={item.text} tr={char ? undefined : item.tr} lang={lang} hideTr={hideTr} className={`text-center font-black ${char ? 'text-8xl' : 'text-3xl'}`} />
      ) : (
        <p className="text-center text-3xl font-black">
          {item.emoji && <span className="mb-2 block text-6xl">{item.emoji}</span>}
          {item.es}
        </p>
      )}
    </TextEntry>
  )
}
/** Sonidos de una letra: exactos, sin tolerancia, salvo acentos. «a / e» admite cualquiera. */
function checkChar(v: string, item: Item): Check {
  const plain = (s: string) => normalize(s).normalize('NFD').replace(/[̀-ͯ]/g, '')
  return { result: item.es.split('/').some((s) => plain(s) === plain(v)) ? 'ok' : 'wrong' }
}

function Dictation({ ex: { item }, lang, done, onSubmit }: ExProps<'dictation'>) {
  useAutoSpeak(item.text, lang)
  return (
    <TextEntry title="Escucha y escribe" lang={lang} done={done} placeholder="Lo que oyes" check={(v) => checkAnswer(v, accepted(item), lang, item.tr)} onSubmit={onSubmit}>
      <div className="flex items-center gap-4">
        <SpeakButton big text={item.text} lang={lang} />
        <SpeakButton slow text={item.text} lang={lang} />
      </div>
    </TextEntry>
  )
}

/* ---------- Decir en voz alta ---------- */
function Speak({ ex: { text, tr, es }, lang, hideTr, done, onSubmit }: ExProps<'speak'>) {
  useAutoSpeak(text, lang)
  const [mode, setMode] = useState<'auto' | 'self'>(canRecognize() ? 'auto' : 'self')
  const [hearing, setHearing] = useState(false)
  const [msg, setMsg] = useState('')
  const cancel = useRef<() => void>(undefined)
  useEffect(() => () => cancel.current?.(), [])
  const record = async () => {
    stopSpeaking()
    setMsg('')
    setHearing(true)
    const l = listen(lang)
    cancel.current = l.cancel
    const heard = await l.result
    setHearing(false)
    if (heard === null) {
      setMode('self')
      setMsg('Aquí no puedo usar el micrófono: repítelo y valórate.')
    } else if (heard.some((h) => spokenMatches(h, text, lang))) onSubmit({ result: 'ok', hint: '¡Qué bien suena!' })
    else if (heard.length) setMsg(`He entendido «${heard[0]}». Prueba otra vez o valórate.`)
    else setMsg('No te he oído. Prueba otra vez.')
  }
  return (
    <Frame
      title="Escucha y repite en voz alta"
      action={
        <div className="grid gap-2">
          {mode === 'auto' && (
            <Button variant="coral" disabled={done || hearing} quiet onClick={() => void record()}>
              <Icon name="mic" /> {hearing ? 'Te escucho…' : 'Toca y habla'}
            </Button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Button variant="plain" disabled={done} quiet onClick={() => onSubmit({ result: 'almost', hint: 'Lo repasaremos pronto' })}>Me cuesta</Button>
            <Button variant={mode === 'self' ? 'brand' : 'plain'} disabled={done} quiet onClick={() => onSubmit({ result: 'ok' })}>Me sale bien</Button>
          </div>
        </div>
      }
    >
      <div className="my-auto flex flex-col items-center gap-5 py-5 text-center">
        <div className="flex gap-4">
          <SpeakButton big text={text} lang={lang} />
          <SpeakButton slow text={text} lang={lang} />
        </div>
        <Foreign text={text} tr={tr} lang={lang} hideTr={hideTr} className="text-3xl font-black" trClass="text-lg" />
        <p className="text-lg text-soft">{es}</p>
        <p role="status" className="min-h-12 text-base text-brand-ink">{msg}</p>
      </div>
    </Frame>
  )
}

export function ExerciseView(p: ExProps) {
  switch (p.ex.type) {
    case 'new': return <NewCard {...(p as ExProps<'new'>)} />
    case 'choose': return <Choose {...(p as ExProps<'choose'>)} />
    case 'listen': return <Listen {...(p as ExProps<'listen'>)} />
    case 'build': return <Build {...(p as ExProps<'build'>)} />
    case 'match': return <Match {...(p as ExProps<'match'>)} />
    case 'cloze': return <Cloze {...(p as ExProps<'cloze'>)} />
    case 'write': return <Write {...(p as ExProps<'write'>)} />
    case 'dictation': return <Dictation {...(p as ExProps<'dictation'>)} />
    case 'speak': return <Speak {...(p as ExProps<'speak'>)} />
  }
}

/** Respuesta correcta que se enseña en la barra inferior. */
export function solution(ex: Exercise): { text: string; tr?: string; es: string } {
  if (ex.type === 'build' || ex.type === 'speak') return { text: ex.text, tr: ex.tr, es: ex.es }
  if (ex.type === 'cloze') return { text: ex.item.ex!, tr: ex.item.exTr, es: ex.item.exEs! }
  return { text: ex.item.text, tr: ex.item.tr, es: ex.item.es }
}
