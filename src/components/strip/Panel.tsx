import type { Panel as PanelData } from '../../content/types'
import { speakerName } from '../../content'
import Bubble from './Bubble'
import Caption from './Caption'
import Gutter from './Gutter'
import HoldDoor from './HoldDoor'
import SceneWindow from './SceneWindow'
import Sfx from './Sfx'

/*
 * One entry from chapters.json → the matching strip primitive. `side` alternates speech
 * bubbles left and right within a chapter, as when two people talk across a panel. `id` is
 * unique along the strip (chapter id + index) and names a window's shot key.
 */
export default function Panel({ panel, side, id }: { panel: PanelData; side: 'left' | 'right'; id: string }) {
  switch (panel.kind) {
    case 'narration':
      return <Caption text={panel.text} enter={panel.enter} />
    case 'bubble':
      return <Bubble speaker={speakerName(panel.speaker)} text={panel.text} style={panel.style} side={side} />
    case 'sfx':
      return <Sfx ko={panel.ko} en={panel.en} after={panel.after} />
    case 'window':
      return <SceneWindow alt={panel.alt} shot={panel.shot} shotId={id} size={panel.size} />
    case 'gutter':
      return <Gutter size={panel.size} tone={panel.tone} transition={panel.transition} />
    case 'interactive':
      if (panel.action === 'hold-door') return <HoldDoor label={panel.label} />
      // The other interactive moments (Release, the quiz...) arrive in later milestones
      return (
        <div className="cell">
          <p className="caption">{panel.label}</p>
        </div>
      )
  }
}
