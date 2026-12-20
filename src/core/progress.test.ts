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
const quiz = level('quiz')
const memory = level('memory')
const groupPhoto = level('familienfoto')
const trees = level('weihnachtsbaeume')
const answer = (text: string) => ({ type: 'answer', text })
const confirmPhotos = (count: number) => ({ type: 'confirm-photos', count })

function finishQuiz() {
  const started = startLevel(quiz, emptyProgress(mission))
  return ['Schnee', 'Eis', 'Dezember', 'Sonne'].reduce(
    (progress, response) => dispatchGameAction(quiz, progress, answer(response)), started,
  )
}

describe('Missionsfortschritt', () => {
  it('schaltet die Fotoaufgaben nach Quiz und Memory frei und prüft beide für den Gutschein', () => {
    const initial = emptyProgress(mission)
    expect(startLevel(memory, initial)).toBe(initial)
    expect(dispatchGameAction(quiz, initial, answer('Schnee'))).toBe(initial)
    const entered = finishQuiz()
    expect(startLevel(quiz, entered)).toBe(entered)
    expect(dispatchGameAction(quiz, entered, answer('Schnee'))).toBe(entered)
    expect(levelStatus(memory, entered)).toBe('available')
    expect(levelStatus(trees, entered)).toBe('locked')
    const mem = startLevel(memory, entered)
    const state = mem.attempts.get(memory.id)?.state as { deck: number[] }
    const matched = Array.from({ length: 10 }, (_, pair) => pair).reduce((progress, pair) => {
      const first = dispatchGameAction(memory, progress, { type: 'flip', index: state.deck.indexOf(pair) })
      return dispatchGameAction(memory, first, { type: 'flip', index: state.deck.indexOf(pair + 10) })
    }, mem)
    expect(levelStatus(groupPhoto, matched)).toBe('available')
    expect(levelStatus(trees, matched)).toBe('available')
    const partial = dispatchGameAction(trees, startLevel(trees, matched), confirmPhotos(2))
    expect(rewardUnlocked(mission, partial)).toBe(false)
    const complete = dispatchGameAction(groupPhoto, startLevel(groupPhoto, partial), confirmPhotos(1))
    expect(rewardUnlocked(mission, complete)).toBe(true)
  })

  it('speichert Fehlversuche und setzt das Quiz nach Wiederherstellung fort', () => {
    const started = startLevel(quiz, emptyProgress(mission))
    const halfway = dispatchGameAction(quiz, started, answer('Schnee'))
    const failed = dispatchGameAction(quiz, halfway, answer('Wasser'))
    const { progress, reset } = restoreProgress(mission, encodeProgress(failed))
    expect(reset).toBe(false)
    expect(progress.attempts.get(quiz.id)).toMatchObject({
      status: 'failure', state: { cursor: 1 }, progress: 0.25,
    })
    expect(() => dispatchGameAction(quiz, progress, { type: 'invalid' })).toThrow()
    const continued = dispatchGameAction(quiz, progress, answer('Eis'))
    expect(continued.attempts.get(quiz.id)?.state).toEqual({ cursor: 2 })
  })

  it('setzt bei einer inkompatiblen Modulversion auch abhängige Level zurück', () => {
    const entered = finishQuiz()
    const continued = startLevel(memory, entered)
    const attempt = continued.attempts.get(quiz.id)
    if (!attempt) throw new Error('Das Quiz sollte abgeschlossen sein.')
    continued.attempts.set(quiz.id, { ...attempt, stateVersion: 999 })
    const loaded = restoreProgress(mission, encodeProgress(continued))
    expect(loaded.reset).toBe(true)
    expect(loaded.progress.attempts.size).toBe(0)
    expect(levelStatus(memory, loaded.progress)).toBe('locked')
  })

  it('verwirft Spielstände anderer Missionsrevisionen', () => {
    const nextMission = { ...mission, revision: mission.revision + 1 }
    const restored = restoreProgress(nextMission, encodeProgress(finishQuiz()))
    expect(restored).toEqual({ reset: true, progress: emptyProgress(nextMission) })
  })

  it('nutzt den Speicherport und fängt beschädigte oder unerreichbare Spielstände ab', () => {
    const data = new Map<string, string>()
    const store: ProgressStore = {
      read: (id) => data.get(id) ?? null,
      write: (id, value) => { data.set(id, value) },
    }
    const recorded: Progress = finishQuiz()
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
