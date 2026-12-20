import { useEffect } from 'react'
import { z } from 'zod'
import { defineGame, gameContractVersion, type GameViewProps } from '../../core/game-module'
import './memory.css'

const pairs = 10
const tiles = 2 * pairs
const index = z.number().int().min(0).max(tiles - 1)
const unique = (values: number[]) => new Set(values).size === values.length
const configSchema = z.strictObject({
  cards: z.array(z.strictObject({
    alt: z.string().trim().min(1),
    src: z.string().trim().min(1).optional(),
  })).length(pairs),
}).refine(({ cards }) => new Set(cards.map(({ src, alt }) => src ?? alt)).size === pairs, 'Zehn verschiedene Motive angeben.')
const stateSchema = z.strictObject({
  deck: z.array(index).length(tiles).refine(unique),
  open: z.array(index).max(2).refine(unique),
  found: z.array(index).max(tiles).refine(unique),
})
const actionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('flip'), index }),
  z.strictObject({ type: z.literal('hide') }),
])

function shuffledDeck() {
  const deck = Array.from({ length: tiles }, (_, value) => value)
  for (let cursor = deck.length - 1; cursor > 0; cursor -= 1) {
    const swap = Math.floor(Math.random() * (cursor + 1))
    const current = deck[cursor]!
    deck[cursor] = deck[swap]!
    deck[swap] = current
  }
  return deck
}

function MemoryView({ config, state, dispatch }: GameViewProps<
  z.infer<typeof configSchema>, z.infer<typeof stateSchema>, z.infer<typeof actionSchema>
>) {
  const waiting = state.open.length === 2
  useEffect(() => {
    if (!waiting) return
    const timer = window.setTimeout(() => dispatch({ type: 'hide' }), 1000)
    return () => window.clearTimeout(timer)
  }, [waiting, dispatch])

  return (
    <div>
      <p role="status">{state.found.length / 2} von {pairs} Paaren gefunden</p>
      <div className="memory-grid" role="group" aria-label="Memory-Spielfeld">
        {state.deck.map((value, position) => {
          const found = state.found.includes(position)
          const shown = found || state.open.includes(position)
          const card = config.cards[value % pairs]!
          const name = `Karte ${position + 1}`
          return (
            <button type="button" className="memory-card" key={position} aria-pressed={shown}
              aria-disabled={waiting || shown} data-found={found}
              aria-label={shown ? `${name}: ${card.alt}${found ? ', gefunden' : ''}` : name}
              onClick={() => { if (!waiting && !shown) dispatch({ type: 'flip', index: position }) }}>
              {shown && card.src ? <img src={card.src} alt="" draggable={false} /> : (
                <span aria-hidden="true">{shown ? card.alt : '✦'}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export const memory = defineGame({
  id: 'memory',
  contractVersion: gameContractVersion,
  stateVersion: 1,
  configSchema,
  stateSchema,
  actionSchema,
  initialize: () => ({ deck: shuffledDeck(), open: [], found: [] }),
  update(_config, state, action) {
    const progress = state.found.length / tiles
    if (progress === 1) return { state, status: 'complete', progress }
    if (action.type === 'hide') {
      return { state: state.open.length === 2 ? { ...state, open: [] } : state, status: 'progress', progress }
    }
    const position = action.index
    if (state.open.length === 2 || state.open.includes(position) || state.found.includes(position)) {
      return { state, status: 'progress', progress }
    }
    const first = state.open[0]
    if (first === undefined || state.deck[first]! % pairs !== state.deck[position]! % pairs) {
      return { state: { ...state, open: [...state.open, position] }, status: 'progress', progress }
    }
    const found = [...state.found, first, position]
    return {
      state: { ...state, found, open: [] },
      status: found.length === tiles ? 'complete' : 'progress',
      progress: found.length / tiles,
      message: found.length === tiles ? 'Alle zehn Paare gefunden.' : undefined,
    }
  },
  View: MemoryView,
})
