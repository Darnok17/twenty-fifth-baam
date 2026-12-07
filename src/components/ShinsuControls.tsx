import { baam as data } from '../content'
import { releaseWave, setState, useStore } from '../lib/store'

/*
 * The three measures of shinsu from the series, as live controls:
 *   Baang (방) how many units, Myun (면) their size, Soo (수) their density.
 * The 3D scene uses these values while the shinsu lab is the shot (see ShotDirector and
 * Baang in src/components/scene/).
 */
type Key = 'baang' | 'myun' | 'soo'

function Control({
  k,
  min,
  max,
  step,
  format,
  highlight,
}: {
  k: Key
  min: number
  max: number
  step: number
  format: (v: number) => string
  highlight: boolean
}) {
  const value = useStore((s) => s[k])
  const info = data.shinsu[k]
  const id = `shinsu-${k}`
  return (
    <div className="shinsu-control grid grid-cols-[5.25rem_minmax(0,1fr)_2.25rem] items-center gap-x-3" data-highlight={highlight || undefined}>
      <label htmlFor={id} className="flex items-baseline gap-1.5 text-[16px]" title={info.desc}>
        <span lang="ko" className="ko-sys text-vermilion">{info.ko}</span>
        <span className="text-paper">{info.name}</span>
      </label>
      <input
        id={id}
        type="range"
        className="slider"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-describedby={`${id}-desc`}
        onChange={(e) => setState({ [k]: Number(e.target.value) })}
      />
      <span className="text-right text-[16px] tabular-nums text-paper">{format(value)}</span>
      <span id={`${id}-desc`} className="sr-only">{info.desc}</span>
    </div>
  )
}

/** `highlight`: which measure to emphasize (the shinsu lab lights the one its explainer is on). */
export default function ShinsuControls({ highlight }: { highlight?: Key } = {}) {
  return (
    <div className="flex w-full max-w-[21rem] flex-col gap-1.5 rounded-lg border border-rule bg-ink/70 px-4 py-3 backdrop-blur-md">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-[14px] font-semibold tracking-[0.08em] uppercase text-paper">Shinsu</span>
        <button
          type="button"
          onClick={releaseWave}
          className="text-[16px] text-paper underline decoration-vermilion decoration-1 underline-offset-4 transition-colors hover:text-vermilion focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-vermilion"
        >
          Release
        </button>
      </div>
      <Control k="baang" highlight={highlight === 'baang'} min={1} max={5} step={1} format={(v) => String(v)} />
      <Control k="myun" highlight={highlight === 'myun'} min={0} max={1} step={0.01} format={(v) => String(Math.round(v * 100))} />
      <Control k="soo" highlight={highlight === 'soo'} min={0} max={1} step={0.01} format={(v) => String(Math.round(v * 100))} />
    </div>
  )
}
