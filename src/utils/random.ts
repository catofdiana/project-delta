export type Rng = () => number

export const randomId = (prefix = 'id') => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export const pickOne = <T,>(items: T[], rng: Rng = Math.random): T => items[Math.floor(rng() * items.length)]

export const chance = (probability: number, rng: Rng = Math.random) => rng() < probability

export const weightedPick = <T extends { weight: number }>(items: T[], rng: Rng = Math.random): T => {
  const total = items.reduce((sum, item) => sum + item.weight, 0)
  let cursor = rng() * total
  for (const item of items) {
    cursor -= item.weight
    if (cursor <= 0) return item
  }
  return items[items.length - 1]
}

export const shuffle = <T,>(items: T[], rng: Rng = Math.random): T[] => {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}
