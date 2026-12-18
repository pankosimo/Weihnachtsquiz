const leadingArticle = /^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines) /
const letters = /^\p{L}+$/u

export function normalizeAnswer(text: string): string {
  return text.normalize('NFC').toLocaleLowerCase('de-DE').trim().replace(/\s+/gu, ' ')
}

function isSmallTypo(input: string, expected: string): boolean {
  if (expected.length < 5 || !letters.test(expected) || !letters.test(input)) return false
  if (Math.abs(input.length - expected.length) > 1) return false

  let first = 0
  while (first < expected.length && input[first] === expected[first]) first += 1
  if (input.length < expected.length) return input.slice(first) === expected.slice(first + 1)
  if (input.length > expected.length) return input.slice(first + 1) === expected.slice(first)
  return input.slice(first + 1) === expected.slice(first + 1) ||
    (input[first] === expected[first + 1] && input[first + 1] === expected[first] &&
      input.slice(first + 2) === expected.slice(first + 2))
}

export function matchesAnswer(input: string, answers: readonly string[], allowTypos: boolean): boolean {
  const normalized = normalizeAnswer(input)
  if (!normalized) return false
  const inputWords = normalized.replace(leadingArticle, '').split(' ')

  return answers.some((answer) => {
    const expected = normalizeAnswer(answer)
    if (normalized === expected) return true

    const expectedWords = expected.replace(leadingArticle, '').split(' ')
    if (inputWords.length !== expectedWords.length) return false

    let typoUsed = false
    for (const [index, actual] of inputWords.entries()) {
      const word = expectedWords[index]
      if (word === actual) continue
      if (!word || !allowTypos || typoUsed || !isSmallTypo(actual, word)) return false
      typoUsed = true
    }
    return true
  })
}
