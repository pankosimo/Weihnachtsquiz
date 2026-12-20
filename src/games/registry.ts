import type { RegisteredGame } from '../core/game-module'
import { photoTask } from './fotoaufgabe'
import { freeTextQuiz } from './freitext-quiz'
import { memory } from './memory'

export const gameRegistry: readonly RegisteredGame[] = [freeTextQuiz, memory, photoTask]
