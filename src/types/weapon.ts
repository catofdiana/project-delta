import type { Rarity } from './item'

export type WeaponCategory =
  | '手枪'
  | '冲锋枪'
  | '突击步枪'
  | '战斗步枪'
  | '精确射手步枪'
  | '狙击步枪'
  | '轻机枪'
  | '霰弹枪'

export type Weapon = {
  id: string
  name: string
  category: WeaponCategory
  caliber: string
  damageBody: number
  damageArmor: number
  fireRate: number
  effectiveRange: number
  recoil: number
  handling: number
  accuracy: number
  noise: number
  weight: number
  baseValue: number
  compatibleAmmo: string[]
  description: string
}

export type Ammo = {
  id: string
  name: string
  caliber: string
  penetrationLevel: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
  fleshMultiplier: number
  armorMultiplier: number
  rarity: Rarity
  baseValue: number
  stackSize: number
  description: string
}
