import demo from './winter-werkstatt.json'

export const pagesMission = {
  ...demo,
  id: 'winter-quiz-memory',
  revision: 1,
  title: 'Winterquiz und Memory',
  introduction: 'Beantworte vier Fragen und finde danach alle zehn Memory-Paare.',
  levels: demo.levels.filter(({ id }) => id === 'quiz' || id === 'memory'),
  reward: {
    title: 'Geschafft!',
    description: 'Du hast alle Fragen beantwortet und alle Memory-Paare gefunden.',
    code: 'WINTER-DEMO',
    requires: ['memory'],
  },
}
