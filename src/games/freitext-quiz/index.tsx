import { useEffect, useId, useRef, useState } from 'react'
import { z } from 'zod'
import { defineGame, gameContractVersion, type GameModule, type GameViewProps } from '../../core/game-module'
import { matchesAnswer } from './answers'
import { Slideshow } from './slideshow'
import './quiz.css'

export const maxAnswerLength = 120
const questionSchema = z.strictObject({
  prompt: z.string().trim().min(1),
  answers: z.array(z.string().trim().min(1).max(maxAnswerLength)).min(1),
  allowTypos: z.boolean().optional(),
  slides: z.array(z.strictObject({ src: z.string().trim().min(1), alt: z.string().trim().min(1) })).optional(),
})
const configSchema = z.strictObject({ questions: z.array(questionSchema).min(1) })
const stateSchema = z.strictObject({ cursor: z.number().int().nonnegative(), showingSlides: z.literal(true).optional() })
const actionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('answer'), text: z.string().max(maxAnswerLength) }),
  z.strictObject({ type: z.literal('finish-slides') }),
])

export type FreeTextQuizConfig = z.infer<typeof configSchema>
type State = z.infer<typeof stateSchema>
type Action = z.infer<typeof actionSchema>

function FreeTextView({ config, state, dispatch }: GameViewProps<FreeTextQuizConfig, State, Action>) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const focusNextQuestion = useRef(false)
  const [draft, setDraft] = useState({ cursor: state.cursor, text: '' })
  useEffect(() => {
    if (focusNextQuestion.current && input.current) {
      input.current.focus()
      focusNextQuestion.current = false
    }
  }, [state.cursor])
  const question = config.questions[state.cursor]
  if (!question) return null
  if (state.showingSlides) {
    return <Slideshow slides={question.slides ?? []}
      finishLabel={state.cursor + 1 === config.questions.length ? 'Quiz abschließen' : 'Zur nächsten Frage'}
      onFinish={() => {
        focusNextQuestion.current = true
        dispatch({ type: 'finish-slides' })
      }} />
  }
  const text = draft.cursor === state.cursor ? draft.text : ''

  return (
    <form className="freitext-quiz" onSubmit={(event) => {
      event.preventDefault()
      if (!text.trim()) return
      dispatch({ type: 'answer', text })
      input.current?.focus()
    }}>
      <fieldset>
        <legend id={`${id}-question`}>{question.prompt}</legend>
        <p className="question-count">Frage {state.cursor + 1} von {config.questions.length}</p>
        <label htmlFor={id}>Deine Antwort</label>
        <input ref={input} id={id} type="text" value={text} maxLength={maxAnswerLength}
          aria-describedby={`${id}-question`} autoComplete="off" autoCorrect="off" spellCheck={false}
          onChange={(event) => setDraft({ cursor: state.cursor, text: event.target.value })} />
      </fieldset>
      <button className="button primary" disabled={!text.trim()}>Antwort prüfen</button>
    </form>
  )
}

const module = {
  id: 'freitext-quiz',
  contractVersion: gameContractVersion,
  stateVersion: 1,
  configSchema,
  stateSchema,
  actionSchema,
  initialize: () => ({ cursor: 0 }),
  update(config, state, action) {
    const total = config.questions.length
    if (state.cursor === total) return { state, status: 'complete', progress: 1 }
    const question = config.questions[state.cursor]
    if (!question) throw new Error('Der Quiz-Spielstand passt nicht zur Konfiguration.')
    const pending = { state, status: 'progress' as const, progress: state.cursor / total }
    if (state.showingSlides && action.type !== 'finish-slides') return pending
    if (!state.showingSlides && action.type !== 'answer') return pending
    if (action.type === 'answer' && !matchesAnswer(action.text, question.answers, question.allowTypos ?? true)) {
      return {
        state,
        status: 'failure',
        progress: state.cursor / total,
        message: 'Das war noch nicht richtig. Versuch es noch einmal.',
      }
    }

    if (action.type === 'answer' && question.slides?.length) {
      return { ...pending, state: { ...state, showingSlides: true }, message: 'Richtig!' }
    }

    const cursor = state.cursor + 1
    const complete = cursor === total
    return {
      state: { cursor },
      status: complete ? 'complete' : 'progress',
      progress: cursor / total,
      message: complete ? 'Alle Fragen richtig beantwortet.' : 'Richtig! Weiter geht’s mit der nächsten Frage.',
    }
  },
  View: FreeTextView,
} satisfies GameModule<FreeTextQuizConfig, State, Action>

export const freeTextQuiz = defineGame(module)
