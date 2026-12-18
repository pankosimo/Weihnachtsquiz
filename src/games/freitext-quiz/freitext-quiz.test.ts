import { describe, expect, it } from 'vitest'
import { freeTextDemo } from './demo'
import { freeTextQuiz } from './index'

const submit = (text: string) => ({ type: 'answer', text })

describe('Freitext-Quiz', () => {
  const game = freeTextQuiz.bind({
    questions: freeTextDemo.questions.map(({ prompt, answers }) => ({ prompt, answers })),
  })

  it.each([
    'HASelMAUS', '  eine   Haselmaus  ', 'Maus', 'die Maus',
    'Haselmuas', 'Hasselmaus', 'Haselmus', 'Haselmausx', 'Haselmaos',
  ])('accepts %s as the first answer', (text) => {
    expect(game.update(game.initialize(), submit(text))).toMatchObject({
      status: 'progress', state: { cursor: 1 }, progress: 0.5,
    })
  })

  it.each(['Haus', 'Muas', 'Feldmaus', 'Hasel', 'keine Haselmaus', 'Haselmaus oder Maus', '  '])(
    'keeps the first question active on %s',
    (text) => {
      expect(game.update(game.initialize(), submit(text))).toMatchObject({
        status: 'failure', state: { cursor: 0 }, progress: 0,
      })
    },
  )

  it('uses the saved question and stays complete after the last answer', () => {
    const halfway = game.update(game.initialize(), submit('die Maus'))
    const restored = game.restore(JSON.parse(JSON.stringify(halfway.state)))
    expect(game.update(restored, submit('Haselmaus'))).toMatchObject({ status: 'failure', state: restored })
    const complete = game.update(restored, submit('der MARS'))
    expect(complete).toMatchObject({ status: 'complete', state: { cursor: 2 }, progress: 1 })
    expect(game.update(complete.state, submit('Jupiter'))).toMatchObject({ status: 'complete', state: complete.state })
    expect(game.initialize()).toEqual({ cursor: 0 })
  })

  it('only tolerates one typo across a complete phrase and keeps digits exact', () => {
    const phrases = freeTextQuiz.bind({ questions: [{ prompt: 'Demo', answers: ['die lange Reise', '12345'] }] })
    for (const text of ['LANGE Reise', 'eine lange Riese', '12345']) {
      expect(phrases.update(phrases.initialize(), submit(text)).status).toBe('complete')
    }
    for (const text of ['lnage Riese', 'Reise', 'lange Reise heute', '12354']) {
      expect(phrases.update(phrases.initialize(), submit(text)).status).toBe('failure')
    }
  })

  it('allows questions to disable typo tolerance and rejects empty answer lists', () => {
    const exact = freeTextQuiz.bind({
      questions: [{ prompt: 'Demo', answers: ['Haselmaus'], allowTypos: false }],
    })
    expect(exact.update(exact.initialize(), submit('die HASELMAUS')).status).toBe('complete')
    expect(exact.update(exact.initialize(), submit('Haselmuas')).status).toBe('failure')
    for (const answers of [[], ['   ']]) {
      expect(() => freeTextQuiz.bind({ questions: [{ prompt: 'Demo', answers }] })).toThrow()
    }
  })

  it('only advances after the question’s slideshow and restores that phase from JSON', () => {
    const galleryGame = freeTextQuiz.bind(freeTextDemo)
    const initial = galleryGame.initialize()
    const finishSlides = { type: 'finish-slides' }
    expect(galleryGame.update(initial, finishSlides).state).toEqual(initial)
    expect(galleryGame.update(initial, submit('Haus')).state).toEqual(initial)

    const first = galleryGame.update(initial, submit('die Maus'))
    expect(first).toMatchObject({ status: 'progress', state: { cursor: 0, showingSlides: true } })
    const restored = galleryGame.restore(JSON.parse(JSON.stringify(first.state)))
    expect(galleryGame.update(restored, submit('Mars')).state).toEqual(restored)
    const next = galleryGame.update(restored, finishSlides)
    expect(next).toMatchObject({ status: 'progress', state: { cursor: 1 }, progress: 0.5 })

    const second = galleryGame.update(next.state, submit('Mars'))
    expect(second).toMatchObject({ status: 'progress', state: { cursor: 1, showingSlides: true } })
    expect(galleryGame.update(second.state, finishSlides)).toMatchObject({
      status: 'complete', state: { cursor: 2 }, progress: 1,
    })
  })

  it('uses the images in each demo folder in filename order', () => {
    expect(freeTextDemo.questions.map(({ slides }) => slides.map(({ alt }) => alt))).toEqual([
      ['Goldene Haselblaetter', 'Mond ueber dem Wald'],
      ['Roter Planet im All', 'Sternenhimmel', 'Marslandschaft'],
    ])
  })
})
