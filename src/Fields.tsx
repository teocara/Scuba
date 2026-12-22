import { useEffect, useRef, type ReactNode, type RefObject } from 'react'

interface Props {
  /** Share of the screen held by the partner, from 0 to 1. */
  share: number
  /** Set to 1 whenever a voice is heard. The boundary swells, then settles. */
  energy?: RefObject<number>
  partner: ReactNode
  learner: ReactNode
}

const WIDTH = 1000
const HEIGHT = 100

function boundary(time: number, energy: number) {
  const swell = 12 + energy * 34
  const points: string[] = []
  for (let x = 0; x <= WIDTH; x += 20) {
    const t = x / WIDTH
    const y = HEIGHT / 2 + swell * (0.7 * Math.sin(t * 6.3 + time) + 0.3 * Math.sin(t * 17 - time * 2.3) * (0.3 + energy))
    points.push(`${x},${y.toFixed(1)}`)
  }
  return `M0,${HEIGHT} L${points.join(' L')} L${WIDTH},${HEIGHT} Z`
}

const RESTING = boundary(2.4, 0.4)

/** Two people, two fields of colour. Whoever is speaking takes up more room. */
export function Fields({ share, energy, partner, learner }: Props) {
  const path = useRef<SVGPathElement>(null)

  useEffect(() => {
    if (!energy || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let last = performance.now()
    let phase = 2.4
    let shown = 0
    const draw = (now: number) => {
      const seconds = Math.min((now - last) / 1000, 0.1)
      last = now
      energy.current *= Math.exp(-seconds * 1.6)
      shown += (energy.current - shown) * Math.min(1, seconds * 9)
      phase += seconds * (0.5 + shown * 4)
      path.current?.setAttribute('d', boundary(phase, shown))
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [energy])

  return (
    <main className="fields">
      <section className="field partner" style={{ flexGrow: share }}>
        <div className="inner">{partner}</div>
      </section>
      <section className="field learner" style={{ flexGrow: 1 - share }}>
        <svg className="boundary" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          <path ref={path} d={RESTING} />
        </svg>
        <div className="inner">{learner}</div>
      </section>
    </main>
  )
}
