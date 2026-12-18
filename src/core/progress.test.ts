import { describe, expect, it } from 'vitest'
import { gameRegistry } from '../games/registry'
import demo from '../missions/winter-werkstatt.json'
import { loadMission } from './mission'
import {
  dispatchGameAction, emptyProgress, encodeProgress, levelStatus, restoreProgress,
  rewardUnlocked, startLevel, type Progress,
} from './progress'
import { loadProgress, saveProgress, type ProgressStore } from './storage'

const mission = loadMission(demo, gameRegistry)
function level(id: string) {
  const found = mission.levels.find((item) => item.id === id)
  if (!found) throw new Error(`Fehlender Testlevel ${id}`)
  return found
}
const entrance = level('eingang')
const observatory = level('sternwarte')
const stockroom = level('lager')
const finale = level('finale')
const answer = (option: number) => ({ type: 'answer', option })

function finishEntrance() {
  const started = startLevel(entrance, emptyProgress(mission))
  const halfway = dispatchGameAction(entrance, started, answer(1))
  return dispatchGameAction(entrance, halfway, answer(2))
}

describe('Missionsfortschritt', () => {
  it('schaltet die parallelen Level frei und prüft beide Voraussetzungen des Finales', () => {
    const initial = emptyProgress(mission)
    expect(startLevel(observatory, initial)).toBe(initial)
    expect(dispatchGameAction(entrance, initial, answer(1))).toBe(initial)
    const entered = finishEntrance()
    expect(startLevel(entrance, entered)).toBe(entered)
    expect(dispatchGameAction(entrance, entered, answer(0))).toBe(entered)
    expect(levelStatus(observatory, entered)).toBe('available')
    expect(levelStatus(stockroom, entered)).toBe('available')

    const stocked = dispatchGameAction(stockroom, startLevel(stockroom, entered), answer(1))
    expect(levelStatus(finale, stocked)).toBe('locked')
    expect(rewardUnlocked(mission, stocked)).toBe(false)

    const both = dispatchGameAction(observatory, startLevel(observatory, stocked), answer(0))
    expect(levelStatus(finale, both)).toBe('available')
    const complete = dispatchGameAction(finale, startLevel(finale, both), answer(2))
    expect(rewardUnlocked(mission, complete)).toBe(true)
  })

  it('speichert Fehlversuche und setzt das Quiz nach Wiederherstellung fort', () => {
    const started = startLevel(entrance, emptyProgress(mission))
    const halfway = dispatchGameAction(entrance, started, answer(1))
    const failed = dispatchGameAction(entrance, halfway, answer(0))
    const { progress, reset } = restoreProgress(mission, encodeProgress(failed))
    expect(reset).toBe(false)
    expect(progress.attempts.get(entrance.id)).toMatchObject({
      status: 'failure', state: { cursor: 1 }, progress: 0.5,
    })
    expect(() => dispatchGameAction(entrance, progress, { type: 'invalid' })).toThrow()
    const complete = dispatchGameAction(entrance, progress, answer(2))
    expect(levelStatus(entrance, complete)).toBe('complete')
  })

  it('setzt bei einer inkompatiblen Modulversion auch abhängige Level zurück', () => {
    const entered = finishEntrance()
    const continued = startLevel(stockroom, entered)
    const attempt = continued.attempts.get(entrance.id)
    if (!attempt) throw new Error('Das Tor sollte abgeschlossen sein.')
    continued.attempts.set(entrance.id, { ...attempt, stateVersion: 999 })
    const loaded = restoreProgress(mission, encodeProgress(continued))
    expect(loaded.reset).toBe(true)
    expect(loaded.progress.attempts.size).toBe(0)
    expect(levelStatus(stockroom, loaded.progress)).toBe('locked')
  })

  it('verwirft Spielstände anderer Missionsrevisionen', () => {
    const nextMission = { ...mission, revision: mission.revision + 1 }
    const restored = restoreProgress(nextMission, encodeProgress(finishEntrance()))
    expect(restored).toEqual({ reset: true, progress: emptyProgress(nextMission) })
  })

  it('nutzt den Speicherport und fängt beschädigte oder unerreichbare Spielstände ab', () => {
    const data = new Map<string, string>()
    const store: ProgressStore = {
      read: (id) => data.get(id) ?? null,
      write: (id, value) => { data.set(id, value) },
    }
    const recorded: Progress = finishEntrance()
    saveProgress(recorded, store)
    expect(loadProgress(mission, store)).toEqual({ progress: recorded, notice: '' })
    data.set(mission.id, '{')
    expect(loadProgress(mission, store).notice).toMatch(/ungültig/)
    expect(loadProgress(mission, {
      ...store,
      read: () => { throw new Error('storage unavailable') },
    }).notice).toMatch(/nicht verfügbar/)
  })
})
