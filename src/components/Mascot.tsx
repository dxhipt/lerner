/** Lerni: una burbuja de conversación con patas, la mascota de Lerner. */
export type Mood = 'happy' | 'wave' | 'party' | 'think' | 'sleep'

export function Mascot({ mood = 'happy', size = 140, className = '' }: { mood?: Mood; size?: number; className?: string }) {
  const closed = mood === 'party' || mood === 'sleep'
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" className={className} role="img" aria-label="Lerni, la mascota">
      <ellipse cx="100" cy="188" rx="50" ry="7" fill="#000" opacity=".1" />
      {/* patas */}
      <path d="M80 158v20M120 158v20" stroke="#5526c9" strokeWidth="11" strokeLinecap="round" />
      <path d="M73 181h14M113 181h14" stroke="#ff7a66" strokeWidth="11" strokeLinecap="round" />
      {/* brazos */}
      {mood === 'party' ? (
        <path d="M34 92L14 62M166 92l20-30" stroke="#5526c9" strokeWidth="12" strokeLinecap="round" />
      ) : mood === 'wave' ? (
        <path d="M34 112l-16 22M166 96l20-30" stroke="#5526c9" strokeWidth="12" strokeLinecap="round" />
      ) : mood === 'think' ? (
        <path d="M34 112l-16 22M164 130l-24 4" stroke="#5526c9" strokeWidth="12" strokeLinecap="round" />
      ) : (
        <path d="M34 112l-16 22M166 112l16 22" stroke="#5526c9" strokeWidth="12" strokeLinecap="round" />
      )}
      {/* antena con chispa */}
      <path d="M100 44V24" stroke="#5526c9" strokeWidth="7" strokeLinecap="round" />
      <path d="M100 4l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#ff7a66" />
      {/* cuerpo: burbuja de diálogo */}
      <path d="M74 40h52c25 0 44 19 44 44v32c0 25-19 44-44 44H92l-36 20c5-9 6-17 4-24-18-6-30-21-30-40V84c0-25 19-44 44-44z" fill="#7c4dff" />
      <path d="M74 40h52c25 0 44 19 44 44v6c0-25-19-40-44-40H74c-25 0-44 15-44 40v-6c0-25 19-44 44-44z" fill="#a587ff" />
      {/* ojos */}
      {closed ? (
        <path d={mood === 'sleep' ? 'M60 96q12 10 24 0M116 96q12 10 24 0' : 'M60 98q12-14 24 0M116 98q12-14 24 0'} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="73" cy="94" r="18" fill="#fff" />
          <circle cx="127" cy="94" r="18" fill="#fff" />
          <circle cx={mood === 'think' ? 79 : 76} cy={mood === 'think' ? 87 : 96} r="9" fill="#2a2042" />
          <circle cx={mood === 'think' ? 133 : 124} cy={mood === 'think' ? 87 : 96} r="9" fill="#2a2042" />
          <circle cx={mood === 'think' ? 82 : 79} cy={mood === 'think' ? 84 : 92} r="3" fill="#fff" />
          <circle cx={mood === 'think' ? 136 : 127} cy={mood === 'think' ? 84 : 92} r="3" fill="#fff" />
        </>
      )}
      {/* mofletes y boca */}
      <circle cx="52" cy="118" r="8" fill="#ff7a66" opacity=".75" />
      <circle cx="148" cy="118" r="8" fill="#ff7a66" opacity=".75" />
      {mood === 'think' ? (
        <path d="M92 130h16" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      ) : mood === 'sleep' ? (
        <circle cx="100" cy="130" r="6" fill="#fff" />
      ) : (
        <path d="M82 120q18 26 36 0z" fill="#fff" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
      )}
      {mood === 'sleep' && <text x="150" y="44" fontSize="30" fontWeight="900" fill="#a587ff">z</text>}
    </svg>
  )
}

const COLORS = ['#7c4dff', '#ff7a66', '#2fbf7a', '#ffc94d', '#5ab8ff']
export function Confetti() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} className="absolute top-0 animate-fall rounded-sm" style={{ left: `${(i * 37) % 100}%`, width: 8 + (i % 3) * 3, height: 12, background: COLORS[i % COLORS.length], animationDelay: `${(i % 9) * 0.12}s`, animationDuration: `${2 + (i % 5) * 0.35}s` }} />
      ))}
    </div>
  )
}
