import { z } from 'zod'
import { identifier, type BoundGame, type RegisteredGame } from './game-module'

const label = z.string().trim().min(1)
const levelSchema = z.strictObject({
  id: identifier,
  title: label,
  description: label,
  moduleId: identifier,
  config: z.json(),
  requires: z.array(identifier).default([]),
  hints: z.array(label).default([]),
})

const missionSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: identifier,
  revision: z.number().int().positive(),
  title: label,
  introduction: label,
  levels: z.array(levelSchema).min(1),
  reward: z.strictObject({
    title: label,
    description: label,
    code: label,
    requires: z.array(identifier).min(1),
  }),
})

export type Level = z.infer<typeof levelSchema> & { game: BoundGame }
export type Mission = Omit<z.infer<typeof missionSchema>, 'levels'> & {
  levels: Level[]
  dependencyOrder: Level[]
}

export function loadMission(raw: unknown, registry: readonly RegisteredGame[]): Mission {
  const definition = missionSchema.parse(raw)
  const modules = new Map(registry.map((game) => [game.id, game]))
  if (modules.size !== registry.length) throw new Error('Doppelte Modul-ID.')

  const levels = definition.levels.map((level) => {
    const module = modules.get(level.moduleId)
    if (!module) throw new Error(`Level „${level.id}“ verwendet ein unbekanntes Modul.`)
    try {
      return { ...level, game: module.bind(level.config) }
    } catch (error) {
      throw new Error(`Ungültige Spielkonfiguration in Level „${level.id}“.`, { cause: error })
    }
  })

  const levelsById = new Map(levels.map((level) => [level.id, level]))
  if (levelsById.size !== levels.length) throw new Error('Doppelte Level-ID.')

  for (const owner of [...levels, definition.reward]) {
    if (new Set(owner.requires).size !== owner.requires.length) {
      throw new Error(`Doppelte Voraussetzung für „${owner.title}“.`)
    }
    for (const id of owner.requires) {
      if (!levelsById.has(id)) throw new Error(`Unbekannte Level-Voraussetzung „${id}“.`)
    }
  }

  const dependencyOrder: Level[] = []
  const visiting = new Set<string>()
  const visited = new Set<string>()
  function visit(level: Level) {
    if (visiting.has(level.id)) throw new Error(`Zyklische Voraussetzung bei „${level.id}“.`)
    if (visited.has(level.id)) return
    visiting.add(level.id)
    for (const id of level.requires) {
      const prerequisite = levelsById.get(id)
      if (prerequisite) visit(prerequisite)
    }
    visiting.delete(level.id)
    visited.add(level.id)
    dependencyOrder.push(level)
  }
  levels.forEach(visit)

  return { ...definition, levels, dependencyOrder }
}
