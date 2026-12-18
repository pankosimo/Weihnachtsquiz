import type { Mission } from './mission'
import { emptyProgress, encodeProgress, restoreProgress, type Progress } from './progress'

export interface ProgressStore {
  read: (missionId: string) => string | null
  write: (missionId: string, snapshot: string) => void
}

export const browserProgressStore: ProgressStore = {
  read: (missionId) => window.localStorage.getItem(`giftquest:progress:${missionId}`),
  write: (missionId, snapshot) => window.localStorage.setItem(`giftquest:progress:${missionId}`, snapshot),
}

export function loadProgress(mission: Mission, store: ProgressStore) {
  let raw: string | null
  try {
    raw = store.read(mission.id)
  } catch {
    return { progress: emptyProgress(mission), notice: 'Der lokale Speicher ist gerade nicht verfügbar.' }
  }
  if (raw === null) return { progress: emptyProgress(mission), notice: '' }

  try {
    const { progress, reset } = restoreProgress(mission, raw)
    return { progress, notice: reset ? 'Veraltete oder ungültige Spielstände wurden zurückgesetzt.' : '' }
  } catch {
    return { progress: emptyProgress(mission), notice: 'Der gespeicherte Spielstand ist ungültig. Die Mission startet neu.' }
  }
}

export function saveProgress(progress: Progress, store: ProgressStore) {
  store.write(progress.missionId, encodeProgress(progress))
}
