import type { SignalConfig } from './index'

const instructions = 'Schalte alle Felder ein, damit das Signal ankommt. Jedes Antippen ändert auch die direkten Nachbarn.'
const reward = 'Suche den nächsten Umschlag bei der Kaffeetasse.'

export const signalDemos = {
  easy: { size: 3, scramble: [0, 4, 8], instructions, reward },
  medium: { size: 4, scramble: [1, 4, 6, 9, 15], instructions, reward },
  hard: { size: 5, scramble: [0, 2, 4, 6, 9, 12, 14, 17, 18, 24], instructions, reward },
} satisfies Record<string, SignalConfig>
