import { describe, expect, it } from 'vitest'
import { gameRegistry } from '../games/registry'
import demo from '../missions/winter-werkstatt.json'
import { loadMission } from './mission'

describe('Missionskonfiguration', () => {
  it('löst Abhängigkeiten unabhängig von der Anzeigereihenfolge auf', () => {
    const mission = loadMission({ ...demo, levels: [...demo.levels].reverse() }, gameRegistry)
    expect(mission.levels[0]?.id).toBe('weihnachtsbaeume')
    expect(mission.dependencyOrder.map(({ id }) => id)).toEqual([
      'quiz', 'memory', 'weihnachtsbaeume', 'familienfoto',
    ])
  })

  it.each([
    ['unbekannte Module', 'quiz', { moduleId: 'missing' }, /unbekanntes Modul/],
    ['fehlende Voraussetzungen', 'quiz', { requires: ['missing'] }, /Unbekannte Level-Voraussetzung/],
    ['Zyklen', 'quiz', { requires: ['familienfoto'] }, /Zyklische Voraussetzung/],
    ['doppelte Level-IDs', 'memory', { id: 'quiz' }, /Doppelte Level-ID/],
    ['doppelte Voraussetzungen', 'familienfoto', { requires: ['memory', 'memory'] }, /Doppelte Voraussetzung/],
    ['ungültige Modulkonfiguration', 'quiz', { config: { questions: [] } }, /Ungültige Spielkonfiguration/],
  ])('weist %s zurück', (_label, target, changes, message) => {
    const levels = demo.levels.map((level) => level.id === target ? { ...level, ...changes } : level)
    expect(() => loadMission({ ...demo, levels }, gameRegistry)).toThrow(message)
  })
})
