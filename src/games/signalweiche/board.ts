export function flipCross(lit: readonly boolean[], size: number, index: number): boolean[] {
  const row = Math.floor(index / size)
  const column = index % size
  const next = [...lit]
  for (const [dy, dx] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    const y = row + dy
    const x = column + dx
    if (y >= 0 && y < size && x >= 0 && x < size) {
      const neighbor = y * size + x
      next[neighbor] = !next[neighbor]
    }
  }
  return next
}

export function createBoard(size: number, scramble: readonly number[]): boolean[] {
  let lit = Array.from({ length: size * size }, () => true)
  for (const index of scramble) lit = flipCross(lit, size, index)
  return lit
}

export function solve(board: readonly boolean[], size: number): number[] {
  let shortest: number[] | undefined
  // The chosen presses in the first row determine every subsequent row.
  // Pressing a field is the last chance to light the field immediately above it.
  for (let firstRow = 0; firstRow < (1 << size); firstRow += 1) {
    let lit = [...board]
    const presses = []
    for (let index = 0; index < lit.length; index += 1) {
      const press = index < size ? (firstRow & (1 << index)) !== 0 : !lit[index - size]
      if (press) {
        lit = flipCross(lit, size, index)
        presses.push(index)
      }
    }
    if (lit.every(Boolean) && (!shortest || presses.length < shortest.length)) shortest = presses
  }
  return shortest ?? []
}
