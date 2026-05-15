import type { Armor } from './armor'
import type { Ammo, Weapon } from './weapon'

export type EnemyType =
  | '普通巡逻兵'
  | '装备兵'
  | '精英兵'
  | '狙击手'
  | '医疗兵'
  | '重甲兵'
  | '敌对小队成员'
  | '区域首领'

export type Enemy = {
  id: string
  name: string
  type: EnemyType
  health: number
  maxHealth: number
  armorLevel: number
  accuracy: number
  aggression: number
  weapon: Weapon
  ammo: Ammo
  armor?: Armor
  lootValue: number
  description: string
}

export type CombatState = {
  enemy: Enemy
  distance: number
  inCover: boolean
  round: number
  lastMessage: string
}

export type CombatAction = '射击' | '精确射击' | '压制射击' | '更换弹匣' | '使用医疗品' | '投掷道具' | '撤退' | '寻找掩体'

export type CombatOutcome = {
  enemy?: Enemy
  playerDamage: number
  armorDamage: number
  ammoSpent: number
  noise: number
  escaped?: boolean
  defeatedEnemy?: boolean
  defeatedPlayer?: boolean
  logs: string[]
}
