import { z } from 'zod'
import { fraction, gameStatus } from './game-module'
import type { Level, Mission } from './mission'

const attemptSchema = z.object({
  stateVersion: z.number().int().positive(),
  state: z.json(),
  status: gameStatus,
  progress: fraction.optional(),
  message: z.string().optional(),
})

const snapshotSchema = z.object({
  format: z.literal(1),
  missionId: z.string(),
  revision: z.number().int().positive(),
  attempts: z.record(z.string(), z.unknown()),
})

export type Attempt = z.infer<typeof attemptSchema>
export type Progress = Omit<z.infer<typeof snapshotSchema>, 'attempts'> & {
  attempts: Map<string, Attempt>
}

export function emptyProgress(mission: Mission): Progress {
  return { format: 1, missionId: mission.id, revision: mission.revision, attempts: new Map() }
}

function requirementsMet(requires: readonly string[], progress: Progress) {
  return requires.every((id) => progress.attempts.get(id)?.status === 'complete')
}

export function levelStatus(level: Level, progress: Progress) {
  if (!requirementsMet(level.requires, progress)) return 'locked'
  if (progress.attempts.get(level.id)?.status === 'complete') return 'complete'
  return progress.attempts.has(level.id) ? 'in-progress' : 'available'
}

export function rewardUnlocked(mission: Mission, progress: Progress) {
  return requirementsMet(mission.reward.requires, progress)
}

export function startLevel(level: Level, progress: Progress): Progress {
  if (levelStatus(level, progress) !== 'available') return progress
  const attempt: Attempt = {
    stateVersion: level.game.stateVersion,
    state: level.game.initialize(),
    status: 'progress',
  }
  return { ...progress, attempts: new Map(progress.attempts).set(level.id, attempt) }
}

export function dispatchGameAction(level: Level, progress: Progress, action: unknown): Progress {
  const attempt = progress.attempts.get(level.id)
  if (!attempt || levelStatus(level, progress) !== 'in-progress') return progress
  const result = level.game.update(attempt.state, action)
  const updated = {
    ...result,
    stateVersion: attempt.stateVersion,
    progress: result.status === 'complete' ? 1 : result.progress ?? attempt.progress,
  }
  return { ...progress, attempts: new Map(progress.attempts).set(level.id, updated) }
}

export function encodeProgress(progress: Progress): string {
  return JSON.stringify({ ...progress, attempts: Object.fromEntries(progress.attempts) })
}

export function restoreProgress(mission: Mission, raw: string): { progress: Progress; reset: boolean } {
  const progress = emptyProgress(mission)
  const snapshot = snapshotSchema.parse(JSON.parse(raw))
  if (snapshot.missionId !== mission.id || snapshot.revision !== mission.revision) {
    return { progress, reset: true }
  }

  let reset = false
  for (const level of mission.dependencyOrder) {
    if (!Object.hasOwn(snapshot.attempts, level.id)) continue
    try {
      const attempt = attemptSchema.parse(snapshot.attempts[level.id])
      if (attempt.stateVersion !== level.game.stateVersion || !requirementsMet(level.requires, progress)) {
        reset = true
        continue
      }
      progress.attempts.set(level.id, { ...attempt, state: level.game.restore(attempt.state) })
    } catch {
      reset = true
    }
  }
  return { progress, reset }
}
