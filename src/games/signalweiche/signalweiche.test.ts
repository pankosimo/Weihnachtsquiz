import { describe, expect, it } from 'vitest'
import { solve } from './board'
import { signalDemos } from './demo'
import { signalweiche } from './index'

describe('Signalweiche v1', () => {
  it('switches only the tapped field and its orthogonal neighbors', () => {
    const game = signalweiche.bind({ ...signalDemos.easy, scramble: [0] })
    const original = game.initialize()
    expect(original).toEqual({ lit: [false, false, true, false, true, true, true, true, true], moves: 0 })
    const result = game.update(original, { type: 'switch', index: 0 })
    expect(result).toMatchObject({
      status: 'complete',
      progress: 1,
      message: signalDemos.easy.reward,
      state: { lit: Array(9).fill(true), moves: 1 },
    })
    expect(game.update(result.state, { type: 'switch', index: 0 }).state).toEqual(result.state)
    expect(game.initialize()).toEqual(original)
  })

  it('rejects invalid starts and handles playable failures without mutating state', () => {
    for (const scramble of [[-1], [9], [0.5], [], [4, 4]]) {
      expect(() => signalweiche.bind({ ...signalDemos.easy, scramble })).toThrow()
    }
    const game = signalweiche.bind(signalDemos.easy)
    const state = game.initialize()
    const result = game.update(state, { type: 'switch', index: 9 })
    expect(result).toMatchObject({ status: 'failure', state })
    expect(game.restore(JSON.parse(JSON.stringify(state)))).toEqual(state)
    expect(game.update(state, { type: 'switch', index: 0 })).toEqual(
      game.update(game.restore(JSON.parse(JSON.stringify(state))), { type: 'switch', index: 0 }),
    )
    expect(() => game.restore({ lit: [false], moves: 0 })).toThrow()
  })

  it('keeps state-dependent hints optional', () => {
    const game = signalweiche.bind({ ...signalDemos.easy, allowHints: false })
    expect(game.getHints(game.initialize())).toEqual([])
  })

  it.each([
    [signalDemos.easy, 3],
    [signalDemos.medium, 5],
    [signalDemos.hard, 10],
  ] as const)('solves a $size × $size demo and recovers after an extra move', (config, minimum) => {
    const game = signalweiche.bind(config)
    const initial = game.initialize() as { lit: boolean[]; moves: number }
    expect(solve(initial.lit, config.size)).toHaveLength(minimum)
    let result = game.update(initial, { type: 'switch', index: 2 })
    for (let move = 0; move < config.size * config.size && result.status !== 'complete'; move += 1) {
      const hint = game.getHints(result.state)[0]
      const match = hint?.match(/Zeile (\d+), Spalte (\d+)/)
      expect(match).toBeTruthy()
      const index = (Number(match?.[1]) - 1) * config.size + Number(match?.[2]) - 1
      result = game.update(result.state, { type: 'switch', index })
    }
    expect(result).toMatchObject({ status: 'complete', message: config.reward })
    expect(game.getHints(result.state)).toEqual([])
  })
})
