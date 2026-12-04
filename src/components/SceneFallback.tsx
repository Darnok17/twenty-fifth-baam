import { Component, type ReactNode } from 'react'
import { setState } from '../lib/store'

/* Shown instead of the 3D scene when the browser can't run it, or the 3D code fails to load.
 * The rest of the page keeps working either way. */
export function StaticScene({ reason }: { reason: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-5 px-8 text-center">
      <span lang="ko" aria-hidden="true" className="font-kr text-[6rem] leading-none font-black text-paper/10">
        신의 탑
      </span>
      <p className="max-w-xs text-[13px] leading-relaxed text-muted">{reason}</p>
    </div>
  )
}

export class SceneErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    console.error('3D scene failed:', err)
    setState({ modelReady: true })
  }
  render() {
    return this.state.failed ? (
      <StaticScene reason="The 3D view couldn't load. Refreshing the page usually fixes it." />
    ) : (
      this.props.children
    )
  }
}
