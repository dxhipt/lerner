import { langInfo } from './languages'
import type { Settings } from './db'

/* ---------- Voz del sistema ---------- */
const synth: SpeechSynthesis | undefined = typeof window !== 'undefined' ? window.speechSynthesis : undefined
let voices: SpeechSynthesisVoice[] = []
const listeners = new Set<() => void>()
function refresh() {
  voices = synth?.getVoices() ?? []
  listeners.forEach((f) => f())
}
if (synth) {
  refresh()
  synth.addEventListener?.('voiceschanged', refresh)
  // iOS a veces no avisa de que ya están las voces.
  ;[300, 1000, 3000].forEach((t) => setTimeout(() => !voices.length && refresh(), t))
}
export const onVoices = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}

// Voces de broma o robóticas que iOS y macOS mezclan con las buenas.
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|eloquence/i
function score(v: SpeechSynthesisVoice, speech: string) {
  let s = 0
  if (v.lang.replace('_', '-').toLowerCase() === speech.toLowerCase()) s += 4
  if (/premium/i.test(v.name + v.voiceURI)) s += 8
  if (/enhanced|mejorad|natural/i.test(v.name + v.voiceURI)) s += 6
  if (v.localService) s += 2
  if (NOVELTY.test(v.name)) s -= 10
  return s
}
export function voicesFor(lang: string): SpeechSynthesisVoice[] {
  const { speech } = langInfo(lang)
  const base = speech.slice(0, 2).toLowerCase()
  return voices.filter((v) => v.lang.slice(0, 2).toLowerCase() === base).sort((a, b) => score(b, speech) - score(a, speech))
}
export const voicesLoaded = () => voices.length > 0

let settings: Pick<Settings, 'voices' | 'rate' | 'sounds'> = { voices: {}, rate: 'normal', sounds: true }
export const setAudioSettings = (s: typeof settings) => void (settings = s)

export function stopSpeaking() {
  synth?.cancel()
}
/** Lee un texto. Se resuelve al terminar (o si no se puede leer). */
export function speak(text: string, lang: string, opts: { slow?: boolean } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!synth) return resolve()
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    if (lang === 'es') u.lang = 'es-ES'
    else {
      const list = voicesFor(lang)
      const v = list.find((x) => x.voiceURI === settings.voices[lang]) ?? list[0]
      if (v) u.voice = v
      u.lang = v?.lang ?? langInfo(lang).speech
    }
    u.rate = lang === 'es' ? 1 : opts.slow || settings.rate === 'slow' ? 0.6 : 0.92
    // Red de seguridad: iOS a veces no emite «end».
    const timer = setTimeout(resolve, 2500 + text.length * 250)
    const done = () => {
      clearTimeout(timer)
      resolve()
    }
    u.onend = done
    u.onerror = done
    synth.speak(u)
  })
}

/* ---------- Efectos de sonido generados ---------- */
let ctx: AudioContext | undefined
function tone(freq: number, at: number, dur: number, type: OscillatorType, vol: number) {
  const o = ctx!.createOscillator()
  const g = ctx!.createGain()
  o.type = type
  o.frequency.value = freq
  const t = ctx!.currentTime + at
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(ctx!.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}
export function sfx(kind: 'ok' | 'wrong' | 'tap' | 'win') {
  if (!settings.sounds) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state !== 'running') void ctx.resume()
    if (kind === 'ok') [659, 988].forEach((f, i) => tone(f, i * 0.09, 0.28, 'triangle', 0.22))
    else if (kind === 'wrong') [233, 185].forEach((f, i) => tone(f, i * 0.12, 0.28, 'sine', 0.25))
    else if (kind === 'tap') tone(520, 0, 0.06, 'sine', 0.08)
    else [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.45, 'triangle', 0.2))
  } catch {
    /* sin sonido */
  }
}

/* ---------- Reconocimiento de voz (si el navegador lo permite) ---------- */
interface Recognition {
  lang: string
  maxAlternatives: number
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}
type RecCtor = new () => Recognition
const Rec = typeof window !== 'undefined' ? ((window as unknown as Record<string, RecCtor | undefined>).SpeechRecognition ?? (window as unknown as Record<string, RecCtor | undefined>).webkitSpeechRecognition) : undefined
let recBroken = false
export const canRecognize = () => !!Rec && !recBroken

/** Escucha una frase. Devuelve lo entendido, [] si no se oyó nada, o null si no se puede usar el micrófono. */
export function listen(lang: string): { result: Promise<string[] | null>; cancel: () => void } {
  let rec: Recognition | undefined
  const result = new Promise<string[] | null>((resolve) => {
    if (!Rec) return resolve(null)
    try {
      rec = new Rec()
      rec.lang = langInfo(lang).speech
      rec.maxAlternatives = 5
      rec.interimResults = false
      rec.onresult = (e) => resolve(Array.from(e.results[0]).map((a) => a.transcript))
      rec.onerror = (e) => {
        if (e.error === 'no-speech' || e.error === 'aborted') return resolve([])
        recBroken = true
        resolve(null)
      }
      rec.onend = () => resolve([])
      rec.start()
    } catch {
      recBroken = true
      resolve(null)
    }
  })
  return { result, cancel: () => rec?.abort() }
}
