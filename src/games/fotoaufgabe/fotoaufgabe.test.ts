import { describe, expect, it } from 'vitest'
import { photoTaskDemo } from './demo'
import { photoTask } from './index'

describe('Fotoaufgabe', () => {
  const game = photoTask.bind({ ...photoTaskDemo, requiredPhotos: 2 })
  const confirm = (count: number) => ({ type: 'confirm-photos', count })

  it('requires the configured number of photos before completing', () => {
    const state = game.initialize()
    expect(game.update(state, confirm(1))).toMatchObject({ state, status: 'failure' })
    expect(game.update(state, confirm(2))).toMatchObject({
      state: { submitted: true }, status: 'complete', progress: 1,
    })
  })

  it('restores a completed task using only JSON progress', () => {
    const result = game.update(game.initialize(), confirm(2))
    const restored = game.restore(JSON.parse(JSON.stringify(result.state)))
    expect(restored).toEqual({ submitted: true })
    expect(game.update(restored, confirm(0))).toMatchObject({ state: restored, status: 'complete' })
    expect(game.initialize()).toEqual({ submitted: false })
  })

  it('rejects invalid photo counts and empty tasks', () => {
    for (const requiredPhotos of [0, 6, 2.5]) {
      expect(() => photoTask.bind({ ...photoTaskDemo, requiredPhotos })).toThrow()
    }
    expect(() => photoTask.bind({ ...photoTaskDemo, prompt: ' ' })).toThrow()
  })
})
