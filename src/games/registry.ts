import type { RegisteredGame } from '../core/game-module'
import { photoTask } from './fotoaufgabe'
import { freeTextQuiz } from './freitext-quiz'
import { quiz } from './quiz'
import { signalweiche } from './signalweiche'

export const gameRegistry: readonly RegisteredGame[] = [quiz, signalweiche, freeTextQuiz, photoTask]
