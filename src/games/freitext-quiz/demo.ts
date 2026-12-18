/// <reference types="vite/client" />

import type { FreeTextQuizConfig } from './index'
import type { Slide } from './slideshow'

const images = import.meta.glob<string>('./bilder/*/*.{avif,gif,jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
  query: '?inline',
})

function slidesFrom(folder: string): Slide[] {
  return Object.entries(images)
    .filter(([path]) => path.startsWith(`./bilder/${folder}/`))
    .sort(([a], [b]) => a.localeCompare(b, 'de', { numeric: true }))
    .map(([path, src]) => ({
      src,
      alt: path.slice(path.lastIndexOf('/') + 1).replace(/^\d+[-_ ]*/, '').replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ') || 'Diabild',
    }))
}

export const freeTextDemo = {
  questions: [
    {
      prompt: 'Welches kleine Nagetier aus der Familie der Bilche ist für sein goldbraunes Fell bekannt und hält Winterschlaf?',
      answers: ['Haselmaus', 'Maus'],
      slides: slidesFrom('01-haselmaus'),
    },
    {
      prompt: 'Welcher Planet wird auch der Rote Planet genannt?',
      answers: ['Mars'],
      slides: slidesFrom('02-mars'),
    },
  ],
} satisfies FreeTextQuizConfig
