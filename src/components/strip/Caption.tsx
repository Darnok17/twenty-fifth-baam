/* Narration box: a rectangular caption, color-keyed by the chapter's mood (see index.css). */
export default function Caption({ text }: { text: string }) {
  return (
    <div className="cell">
      <p className="caption">{text}</p>
    </div>
  )
}
