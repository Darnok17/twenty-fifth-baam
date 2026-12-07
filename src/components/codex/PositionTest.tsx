import { useId, useRef, useState } from 'react'
import { baam as data } from '../../content'
import quizRaw from '../../content/quiz.json'
import type { QuizFile, Shot } from '../../content/types'
import SceneWindow from '../strip/SceneWindow'

/*
 * Position Test (codex, bonus page 4): a quiz made for this page, not a test from the series.
 * Five playful questions (src/content/quiz.json), each option pointing at one of the five
 * positions in baam.json; the most-picked position wins, ties going to the latest answer.
 * The result shows that position's description and marks whose it is on Baam's team
 * (Baam: Wave Controller, Khun: Light Bearer, Rak: Spear Bearer).
 *
 * Keyboard and screen readers:
 *   - one question at a time, as a native radio group in a <fieldset> (arrow keys pick,
 *     Tab reaches Back / Next); Next stays disabled until an answer is picked
 *   - moving to a question or the result moves focus to its heading, so the question (or the
 *     result) is read next; the fieldset is named "Question 2 of 5" plus the question
 *   - a polite live region announces the result, and the restart
 *   - "Take it again" restarts and returns focus to the first question
 * Above the quiz, a window onto the lighthouse cubes from Khun's position.
 */
const quiz = quizRaw as QuizFile
const positions = data.positions

/** Whose position it is on Baam's team, if anyone's. */
function holder(name: string) {
  const p = positions.find((x) => x.name === name)
  if (!p) return ''
  return p.held ? 'Baam' : (p.teammate ?? '')
}

function tally(answers: (string | null)[]) {
  const counts = new Map<string, number>()
  let best = ''
  let bestN = 0
  // Walk in order, so on a tie the position picked later wins
  for (const a of answers) {
    if (!a) continue
    const n = (counts.get(a) ?? 0) + 1
    counts.set(a, n)
    if (n >= bestN) {
      best = a
      bestN = n
    }
  }
  return { best, counts }
}

export default function PositionTest({ shot }: { shot: Shot }) {
  const total = quiz.questions.length
  const [answers, setAnswers] = useState<(string | null)[]>(() => quiz.questions.map(() => null))
  const [step, setStep] = useState(0) // 0..total-1 questions, total = result
  const [announce, setAnnounce] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const uid = useId()
  const done = step >= total

  // Move focus to the new question's or the result's heading after it renders
  const go = (next: number, message = '') => {
    setStep(next)
    // Clear first, so the same message (a second restart) is announced again
    setAnnounce('')
    requestAnimationFrame(() => {
      setAnnounce(message)
      heading.current?.focus()
    })
  }

  const pick = (q: number, position: string) => setAnswers((a) => a.map((v, i) => (i === q ? position : v)))

  const { best, counts } = tally(answers)
  const result = positions.find((p) => p.name === best)

  const next = () => {
    if (step < total - 1) go(step + 1)
    else {
      const who = holder(best)
      go(total, `Your position: ${best}. ${data.positions.find((p) => p.name === best)?.desc ?? ''}${who ? ` That's ${who}'s position.` : ''}`)
    }
  }

  const restart = () => {
    setAnswers(quiz.questions.map(() => null))
    go(0, `Starting again. Question 1 of ${total}`)
  }

  const q = quiz.questions[Math.min(step, total - 1)]

  return (
    <>
      <SceneWindow
        alt="Floating cubes of light hang in a loose ring around the figure, like lighthouses marking a field."
        shot={shot}
        shotId="codex:positions"
      />
      <div className="cell quiz">
        <p className="codex-intro">{quiz.intro}</p>

        {!done ? (
          <form
            className="quiz__form"
            onSubmit={(e) => {
              e.preventDefault()
              if (answers[step]) next()
            }}
          >
            <fieldset className="quiz__q" key={q.id} aria-labelledby={`${uid}-count ${uid}-text`}>
              <p id={`${uid}-count`} className="quiz__count">
                Question {step + 1} of {total}
              </p>
              <h3 id={`${uid}-text`} ref={heading} tabIndex={-1} className="quiz__text">
                {q.text}
              </h3>
              <div className="quiz__options">
                {q.options.map((o, i) => {
                  const id = `${uid}-${q.id}-${i}`
                  return (
                    <label key={id} htmlFor={id} className="quiz__option">
                      <input
                        id={id}
                        type="radio"
                        name={`${uid}-${q.id}`}
                        value={o.position}
                        checked={answers[step] === o.position}
                        onChange={() => pick(step, o.position)}
                      />
                      <span>{o.text}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <div className="quiz__nav">
              <button type="button" className="quiz__btn quiz__btn--quiet" disabled={step === 0} onClick={() => go(step - 1)}>
                Back
              </button>
              <button type="submit" className="quiz__btn" disabled={!answers[step]}>
                {step === total - 1 ? 'See my position' : 'Next'}
              </button>
            </div>
            <ol className="quiz__dots" aria-hidden="true">
              {quiz.questions.map((x, i) => (
                <li key={x.id} data-state={i === step ? 'current' : answers[i] ? 'done' : undefined} />
              ))}
            </ol>
          </form>
        ) : (
          <div className="quiz__result">
            <p className="quiz__count">Your position</p>
            <h3 ref={heading} tabIndex={-1} className="quiz__result-name display">
              {best}
            </h3>
            {result && <p className="quiz__result-desc">{result.desc}</p>}
            {holder(best) && (
              <p className="quiz__result-who">
                That’s <strong>{holder(best)}’s</strong> position{holder(best) === 'Baam' ? '.' : ' on Baam’s team.'}
              </p>
            )}
            <ul className="quiz__all" aria-label="All five positions">
              {positions.map((p) => {
                const who = holder(p.name)
                const n = counts.get(p.name) ?? 0
                return (
                  <li key={p.name} data-yours={p.name === best || undefined}>
                    <span className="quiz__all-name">
                      {p.name}
                      {p.name === best && <span className="sr-only"> (your result)</span>}
                    </span>
                    {who && <span className="badge">{who}</span>}
                    <span className="quiz__all-n">
                      {n} {n === 1 ? 'pick' : 'picks'}
                    </span>
                  </li>
                )
              })}
            </ul>
            <p className="quiz__fine">In the story, every Regular is given a position at the Position Test on the Second Floor. This quiz is just for fun.</p>
            <button type="button" className="quiz__btn" onClick={restart}>
              Take it again
            </button>
          </div>
        )}
        <p className="sr-only" role="status" aria-live="polite">
          {announce}
        </p>
      </div>
    </>
  )
}
