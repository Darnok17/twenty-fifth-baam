import type { BubblePanel } from '../../content/types'

/*
 * Speech bubble, drawn in SVG so it can stretch to any amount of text:
 *   speech   smooth oval with a pointed tail
 *   shout    ragged, spiky edge (vermilion stroke)
 *   whisper  dashed outline, tail drawn dashed too
 *   thought  dashed outline with a trail of small circles instead of a tail
 * The body is one path in a 100×100 viewBox stretched to the box; the stroke stays
 * constant width thanks to vector-effect. The speaker's name is only for screen readers,
 * as in a printed webtoon where you see who is talking.
 */
type Style = NonNullable<BubblePanel['style']>

// Oval-ish rounded body
const OVAL = 'M50 2 C80 2 98 18 98 50 C98 82 80 98 50 98 C20 98 2 82 2 50 C2 18 20 2 50 2 Z'
// Spiky shout outline: alternate between an outer and an inner radius around the ellipse
const SPIKES = (() => {
  const n = 26
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2
    const r = i % 2 === 0 ? 49 : 41 + ((i * 7) % 5)
    pts.push(`${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`)
  }
  return `M${pts.join(' L')} Z`
})()

/*
 * The tail is drawn twice: an outlined copy behind the body (its top is hidden by the body's
 * fill), and a slightly narrower fill-only copy in front that paints over the body's outline
 * where the two join, so the tail reads as part of one continuous shape.
 */
function Tail({ style, layer }: { style: Style; layer: 'back' | 'front' }) {
  if (style === 'thought') {
    if (layer === 'front') return null
    return (
      <svg className="bubble__tail" viewBox="0 0 40 44" aria-hidden="true">
        <circle cx="18" cy="20" r="6" />
        <circle cx="10" cy="32" r="4" />
        <circle cx="5" cy="40" r="2.5" />
      </svg>
    )
  }
  return (
    <svg className="bubble__tail" viewBox="0 0 40 44" aria-hidden="true">
      {layer === 'back' ? <path className="bubble__tail-back" d="M6 0 L4 42 L32 0 Z" /> : <path className="bubble__tail-front" d="M9 0 L6.6 30 L27 0 Z" />}
    </svg>
  )
}

export default function Bubble({
  speaker,
  text,
  style = 'speech',
  side = 'left',
}: {
  speaker: string
  text: string
  style?: Style
  side?: 'left' | 'right'
}) {
  return (
    <div className="cell">
      <figure className="bubble" data-style={style} data-side={side}>
        <Tail style={style} layer="back" />
        <svg className="bubble__shape" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={style === 'shout' ? SPIKES : OVAL} vectorEffect="non-scaling-stroke" />
        </svg>
        <Tail style={style} layer="front" />
        <blockquote className="bubble__text">
          <p>{text}</p>
        </blockquote>
        <figcaption className="sr-only">
          {style === 'thought' ? 'Thought, ' : style === 'whisper' ? 'Whispered, ' : style === 'shout' ? 'Shouted, ' : 'Said, '}
          {speaker}
        </figcaption>
      </figure>
    </div>
  )
}
