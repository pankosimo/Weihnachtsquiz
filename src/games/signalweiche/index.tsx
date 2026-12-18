import type { CSSProperties } from 'react'
import { z } from 'zod'
import { defineGame, gameContractVersion, type GameModule, type GameViewProps } from '../../core/game-module'
import { createBoard, flipCross, solve } from './board'
import './board.css'

const configSchema = z.strictObject({
  size: z.literal([3, 4, 5]),
  scramble: z.array(z.number().int().nonnegative()).min(1).max(25),
  instructions: z.string().trim().min(1).max(250),
  reward: z.string().trim().max(250).optional(),
  allowHints: z.boolean().optional(),
}).refine(
  ({ size, scramble }) => scramble.every((index) => index < size * size) &&
    !createBoard(size, scramble).every(Boolean),
  'Die Startzüge müssen auf dem Brett liegen und ein ungelöstes Brett ergeben.',
)
const stateSchema = z.strictObject({
  lit: z.array(z.boolean()).refine((lit) => [9, 16, 25].includes(lit.length)),
  moves: z.number().int().nonnegative(),
})
const actionSchema = z.strictObject({ type: z.literal('switch'), index: z.number().int().nonnegative() })

export type SignalConfig = z.infer<typeof configSchema>
type State = z.infer<typeof stateSchema>
type Action = z.infer<typeof actionSchema>

const coordinate = (size: number, index: number) =>
  `Zeile ${Math.floor(index / size) + 1}, Spalte ${index % size + 1}`

function SignalView({ config, state, dispatch }: GameViewProps<SignalConfig, State, Action>) {
  const { size, instructions } = config
  const active = state.lit.filter(Boolean).length
  const completed = active === size * size
  return (
    <div className="signal-game">
      <p className="signal-instructions">{instructions}</p>
      <div className="signal-circuit">
        <div
          className="signal-board"
          style={{ '--size': size } as CSSProperties}
          role="group"
          aria-label={`Schaltbrett, ${size} mal ${size}`}
        >
          {state.lit.map((lit, index) => (
            <button
              key={index}
              type="button"
              className="signal-tile"
              aria-label={coordinate(size, index)}
              aria-pressed={lit}
              aria-disabled={completed}
              onClick={() => { if (!completed) dispatch({ type: 'switch', index }) }}
            >
              <span className="signal-light" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
      <div className="signal-counters" aria-live="polite" aria-atomic="true">
        <div><strong>{active} / {size * size}</strong><span>Aktive Felder</span></div>
        <div><strong>{state.moves}</strong><span>Züge</span></div>
      </div>
    </div>
  )
}

const module = {
  id: 'signalweiche',
  contractVersion: gameContractVersion,
  stateVersion: 1,
  configSchema,
  stateSchema,
  actionSchema,
  initialize: ({ size, scramble }) => ({ lit: createBoard(size, scramble), moves: 0 }),
  update({ size, reward }, state, { index }) {
    if (state.lit.length !== size * size) throw new Error('Das Schaltbrett passt nicht zur Konfiguration.')
    if (state.lit.every(Boolean)) return { state, status: 'complete', progress: 1, message: reward }
    if (index >= state.lit.length) return { state, status: 'failure', message: 'Dieses Feld liegt außerhalb des Bretts.' }
    const lit = flipCross(state.lit, size, index)
    if (lit.every(Boolean)) {
      return { state: { lit, moves: state.moves + 1 }, status: 'complete', progress: 1, message: reward }
    }
    return { state: { lit, moves: state.moves + 1 }, status: 'progress' }
  },
  View: SignalView,
  getHints({ size, allowHints }, state) {
    if (allowHints === false || state.lit.length !== size * size) return []
    const [next] = solve(state.lit, size)
    return next === undefined ? [] : [`Nächster Zug: ${coordinate(size, next)}.`]
  },
} satisfies GameModule<SignalConfig, State, Action>

export const signalweiche = defineGame(module)
