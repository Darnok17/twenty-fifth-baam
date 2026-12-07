import { baam as data } from '../content'
import { releaseWave, setState, useStore } from '../lib/store'

/*
 * The three measures of shinsu from the series, as live controls:
 *   Baang (방) how many units, Myun (면) their size, Soo (수) their density.
 * The 3D scene uses these values while the shinsu lab is the shot (see ShotDirector and
 * Baang in src/components/scene/).
 */
type Key = 'baang' | 'myun' | 'soo'

function Control({ k, min, max, step, format }: { k: Key; min: number; max: number; step: number; format: (v: number) => string }) {
  const value = useStore((s) => s[k])
  const info = data.shinsu[k]
  const id = `shinsu-${k}`
  return (
    <div className="grid grid-cols-[4.75rem_minmax(0,1fr)_2rem] items-center gap-x-3">
      <label htmlFor={id} className="flex items-baseline gap-1.5 text-[13px]" title={info.desc}>
        <span lang="ko" className="font-kr font-black text-vermilion">{info.ko}</span>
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
      <span className="text-right text-[13px] tabular-nums text-muted">{format(value)}</span>
      <span id={`${id}-desc`} className="sr-only">{info.desc}</span>
    </div>
  )
}

export default function ShinsuControls() {
  return (
    <div className="flex w-full max-w-[19rem] flex-col gap-1.5 rounded-lg border border-rule bg-ink/70 px-4 py-3 backdrop-blur-md">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-[13px] font-semibold text-muted">Shinsu</span>
        <button
          type="button"
          onClick={releaseWave}
          className="text-[13px] text-paper underline decoration-vermilion decoration-1 underline-offset-4 transition-colors hover:text-vermilion focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-vermilion"
        >
          Release
        </button>
      </div>
      <Control k="baang" min={1} max={5} step={1} format={(v) => String(v)} />
      <Control k="myun" min={0} max={1} step={0.01} format={(v) => String(Math.round(v * 100))} />
      <Control k="soo" min={0} max={1} step={0.01} format={(v) => String(Math.round(v * 100))} />
    </div>
  )
}
