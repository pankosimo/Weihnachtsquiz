import { describe, expect, it } from 'vitest'
import { gameRegistry } from '../games/registry'
import demo from '../missions/winter-werkstatt.json'
import { loadMission } from './mission'

describe('Missionskonfiguration', () => {
  it('löst Abhängigkeiten unabhängig von der Anzeigereihenfolge auf', () => {
    const mission = loadMission({ ...demo, levels: [...demo.levels].reverse() }, gameRegistry)
    expect(mission.levels[0]?.id).toBe('winterfund')
    expect(mission.dependencyOrder.map(({ id }) => id)).toEqual([
      'winterfund', 'eingang', 'sternwarte', 'lager', 'finale',
    ])
  })

  it.each([
    ['unbekannte Module', 'eingang', { moduleId: 'missing' }, /unbekanntes Modul/],
    ['fehlende Voraussetzungen', 'eingang', { requires: ['missing'] }, /Unbekannte Level-Voraussetzung/],
    ['Zyklen', 'eingang', { requires: ['finale'] }, /Zyklische Voraussetzung/],
    ['doppelte Level-IDs', 'lager', { id: 'eingang' }, /Doppelte Level-ID/],
    ['doppelte Voraussetzungen', 'finale', { requires: ['lager', 'lager'] }, /Doppelte Voraussetzung/],
    ['ungültige Modulkonfiguration', 'eingang', { config: { questions: [] } }, /Ungültige Spielkonfiguration/],
  ])('weist %s zurück', (_label, target, changes, message) => {
    const levels = demo.levels.map((level) => level.id === target ? { ...level, ...changes } : level)
    expect(() => loadMission({ ...demo, levels }, gameRegistry)).toThrow(message)
  })
})
