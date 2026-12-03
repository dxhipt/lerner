import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { sfx, speak } from '../lib/audio'
import { langInfo } from '../lib/languages'

/* ---------- Iconos ---------- */
const PATHS = {
  x: 'M6 6l12 12M18 6L6 18',
  sound: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  lock: 'M6.5 11h11v8.5h-11zM8.5 11V8a3.5 3.5 0 017 0v3',
  star: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z',
  book: 'M12 7c-2-1.6-4.8-2-8-2v13c3.2 0 6 .4 8 2 2-1.6 4.8-2 8-2V5c-3.2 0-6 .4-8 2zM12 7v13',
  home: 'M4 11.5L12 4.5l8 7M6.5 10v9.5h11V10',
  dumbbell: 'M3.5 9.5v5M6.5 7v10M17.5 7v10M20.5 9.5v5M6.5 12h11',
  chart: 'M5 19.5v-6M12 19.5v-15M19 19.5v-9',
  gear: 'M12 15.2a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
  back: 'M14.5 5.5L8 12l6.5 6.5',
  chevron: 'M9.5 5.5L16 12l-6.5 6.5',
  mic: 'M12 4a2.5 2.5 0 00-2.5 2.5v5a2.5 2.5 0 005 0v-5A2.5 2.5 0 0012 4zM6.5 11.5a5.5 5.5 0 0011 0M12 17v3.5',
  play: 'M8 5.5v13l10.5-6.5z',
  pause: 'M8.5 5.5v13M15.5 5.5v13',
  next: 'M6 6v12l8.5-6zM18 6v12',
  flag: 'M6 20.5V4.5h11l-2.5 4 2.5 4H6',
  search: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20 20',
  repeat: 'M5 12a7 7 0 0112-5l2 2M19 4.5V9h-4.5M19 12a7 7 0 01-12 5l-2-2M5 19.5V15h4.5',
  bulb: 'M9.5 17.5h5M10.5 20.5h3M12 3.5a5.8 5.8 0 00-3.4 10.5c.6.5.9 1.2.9 2v.5h5V16c0-.8.3-1.5.9-2A5.8 5.8 0 0012 3.5z',
  plus: 'M12 5v14M5 12h14',
  trash: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7',
  headphones: 'M4.5 15v-2.5a7.5 7.5 0 0115 0V15M4.5 14h3v5.5h-3zM16.5 14h3v5.5h-3z',
} as const
export type IconName = keyof typeof PATHS
export function Icon({ name, size = 24, className = '', fill = false }: { name: IconName; size?: number; className?: string; fill?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  )
}

/* ---------- Botones ---------- */
const VARIANTS = {
  brand: 'bg-brand text-white [--edge:var(--color-brand-deep)]',
  coral: 'bg-coral text-[#3b0f08] [--edge:var(--color-coral-deep)]',
  ok: 'bg-ok text-white [--edge:var(--color-ok-deep)]',
  bad: 'bg-bad text-white [--edge:var(--color-bad-deep)]',
  plain: 'bg-card text-ink border-2 border-line [--edge:var(--color-line)]',
  soft: 'bg-brand-soft text-brand-ink [--edge:transparent]',
}
export function Button({ variant = 'brand', className = '', children, onClick, quiet, ...p }: { variant?: keyof typeof VARIANTS; quiet?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...p}
      onClick={(e) => {
        if (!quiet) sfx('tap')
        onClick?.(e)
      }}
      className={`btn ${p.disabled ? 'bg-line text-soft [--edge:transparent]' : VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  )
}
export function IconButton({ name, label, className = '', size = 26, ...p }: { name: IconName; label: string; size?: number } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} {...p} className={`grid size-12 shrink-0 place-items-center rounded-2xl text-soft active:bg-brand-soft ${className}`}>
      <Icon name={name} size={size} />
    </button>
  )
}

/* ---------- Audio y texto en el idioma ---------- */
export function SpeakButton({ text, lang, big, slow, className = '' }: { text: string; lang: string; big?: boolean; slow?: boolean; className?: string }) {
  const [on, setOn] = useState(false)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])
  return (
    <button
      type="button"
      aria-label={slow ? 'Escuchar despacio' : 'Escuchar'}
      onClick={(e) => {
        e.stopPropagation()
        setOn(true)
        void speak(text, lang, { slow }).then(() => alive.current && setOn(false))
      }}
      className={`grid shrink-0 place-items-center ${big ? 'btn size-28 rounded-[2rem]! bg-brand text-white [--edge:var(--color-brand-deep)]' : 'size-12 rounded-2xl bg-brand-soft text-brand-ink active:opacity-70'} ${on ? 'animate-pulse' : ''} ${className}`}
    >
      {slow ? <span className="text-2xl leading-none">🐢</span> : <Icon name="sound" size={big ? 54 : 26} />}
    </button>
  )
}

/** Texto en el idioma que se aprende, con su dirección y su transcripción. */
export function Foreign({ text, tr, lang, hideTr, className = '', trClass = 'text-base' }: { text: string; tr?: string; lang: string; hideTr?: boolean; className?: string; trClass?: string }) {
  return (
    <span className="block">
      <span lang={langInfo(lang).speech} dir={langInfo(lang).rtl ? 'rtl' : 'ltr'} className={`block ${className}`}>
        {text}
      </span>
      {tr && !hideTr && <span className={`block font-semibold text-soft ${trClass}`}>{tr}</span>}
    </span>
  )
}

/* ---------- Varios ---------- */
export function Bar({ value, color = 'bg-brand', className = 'h-4' }: { value: number; color?: string; className?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className={`w-full overflow-hidden rounded-full bg-line ${className}`}>
      <div className={`h-full rounded-full transition-[width] duration-500 ${color}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Ring({ value, size = 64, children }: { value: number; size?: number; children?: ReactNode }) {
  const r = (size - 9) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={8} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={value >= 1 ? 'var(--color-ok)' : 'var(--color-coral)'} strokeWidth={8} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))} className="transition-[stroke-dashoffset] duration-700" opacity={value > 0 ? 1 : 0} />
      </svg>
      <div className="relative">{children}</div>
    </div>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/45" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="scroller max-h-[85%] w-full animate-sheet rounded-t-[2rem] bg-card px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <h2 className="mb-3 text-2xl font-black">{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function Confirm({ title, text, yes, no = 'Cancelar', danger, onYes, onNo }: { title: string; text: string; yes: string; no?: string; danger?: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <Sheet title={title} onClose={onNo}>
      <p className="mb-5 text-soft">{text}</p>
      <div className="grid gap-3">
        <Button variant={danger ? 'bad' : 'brand'} onClick={onYes}>{yes}</Button>
        <Button variant="plain" onClick={onNo}>{no}</Button>
      </div>
    </Sheet>
  )
}

/** Pantalla completa con cabecera y contenido desplazable. */
export function Page({ title, onBack, children, footer }: { title: string; onBack?: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex h-full flex-col pt-[env(safe-area-inset-top)]">
      <header className="flex min-h-16 items-center gap-1 px-3">
        {onBack ? <IconButton name="back" label="Volver" onClick={onBack} /> : <span className="w-2" />}
        <h1 className="text-2xl font-black">{title}</h1>
      </header>
      <div className="scroller flex-1 px-5 pb-8">{children}</div>
      {footer && <div className="px-5 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">{footer}</div>}
    </div>
  )
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`rounded-3xl border-2 border-line bg-card p-4 ${className}`}>{children}</div>

export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-14 w-full items-center justify-between gap-4 text-left">
      <span>
        <span className="block font-bold">{label}</span>
        {hint && <span className="block text-sm text-soft">{hint}</span>}
      </span>
      <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? 'bg-ok' : 'bg-line'}`}>
        <span className={`absolute top-1 size-6 rounded-full bg-white shadow transition-[left] ${on ? 'left-7' : 'left-1'}`} />
      </span>
    </button>
  )
}
