import { useState } from 'react'
import { z } from 'zod'
import { defineGame, gameContractVersion, type GameViewProps } from '../../core/game-module'

const questionSchema = z.strictObject({
  prompt: z.string().trim().min(1),
  options: z.array(z.string().trim().min(1)).min(2),
  answer: z.number().int().nonnegative(),
}).refine(
  ({ answer, options }) => answer < options.length && new Set(options).size === options.length,
  'Die Lösung muss auf eine eindeutige Antwortoption zeigen.',
)
const configSchema = z.strictObject({ questions: z.array(questionSchema).min(1) })
const stateSchema = z.strictObject({ cursor: z.number().int().nonnegative() })
const actionSchema = z.strictObject({ type: z.literal('answer'), option: z.number().int().nonnegative() })

function QuizView({ config, state, dispatch }: GameViewProps<
  z.infer<typeof configSchema>,
  z.infer<typeof stateSchema>,
  z.infer<typeof actionSchema>
>) {
  const [picked, setPicked] = useState<number>()
  const question = config.questions[state.cursor]
  if (!question) throw new Error('Der Quiz-Spielstand passt nicht zur Konfiguration.')

  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      if (picked !== undefined) dispatch({ type: 'answer', option: picked })
    }}>
      <fieldset className="quiz-options">
        <legend>{question.prompt}</legend>
        <p className="question-count">Frage {state.cursor + 1} von {config.questions.length}</p>
        {question.options.map((option, index) => (
          <label key={option} className="option">
            <input
              type="radio"
              name="quiz-option"
              checked={picked === index}
              onChange={() => setPicked(index)}
            />
            {option}
          </label>
        ))}
      </fieldset>
      <button className="button primary" disabled={picked === undefined}>Antwort prüfen</button>
    </form>
  )
}

export const quiz = defineGame({
  id: 'quiz',
  contractVersion: gameContractVersion,
  stateVersion: 1,
  configSchema,
  stateSchema,
  actionSchema,
  initialize: () => ({ cursor: 0 }),
  update(config, state, action) {
    const question = config.questions[state.cursor]
    if (!question || action.option >= question.options.length) {
      throw new Error('Diese Antwortoption ist nicht verfügbar.')
    }
    if (action.option !== question.answer) {
      return { state, status: 'failure', message: 'Das war noch nicht richtig. Versuch es noch einmal.' }
    }
    const cursor = state.cursor + 1
    const progress = cursor / config.questions.length
    return {
      state: { cursor },
      status: progress === 1 ? 'complete' : 'progress',
      progress,
      message: progress < 1 ? 'Richtig! Weiter geht’s mit der nächsten Frage.' : undefined,
    }
  },
  View: (props) => <QuizView key={props.state.cursor} {...props} />,
})
