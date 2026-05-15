import type { GridSize, Rarity } from './item'

export type BodyPart =
  | '头部'
  | '面部'
  | '颈部'
  | '胸部'
  | '腹部'
  | '左臂'
  | '右臂'
  | '左腿'
  | '右腿'

export type Armor = {
  id: string
  name: string
  slot: '头盔' | '护甲'
  armorLevel: 1 | 2 | 3 | 4 | 5 | 6
  durability: number
  maxDurability: number
  protectedParts: BodyPart[]
  weight: number
  movePenalty: number
  baseValue: number
  rarity: Rarity
  description: string
}

export type ContainerGear = {
  id: string
  name: string
  slot: '背包' | '胸挂' | '安全箱'
  gridSize: GridSize
  weightLimit?: number
  baseValue: number
  rarity: Rarity
  description: string
}
