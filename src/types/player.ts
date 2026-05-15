import type { Armor, ContainerGear } from './armor'
import type { InventoryItem } from './item'
import type { RaidMap } from './map'
import type { Ammo, Weapon } from './weapon'

export type EquipmentSlot =
  | '主武器1'
  | '主武器2'
  | '手枪'
  | '头盔'
  | '护甲'
  | '胸挂'
  | '背包'
  | '安全箱'
  | '医疗品'
  | '弹药'
  | '食物或补给'

export type Loadout = {
  primary1?: Weapon
  primary2?: Weapon
  pistol?: Weapon
  helmet?: Armor
  bodyArmor?: Armor
  chestRig?: ContainerGear
  backpack?: ContainerGear
  secureCase?: ContainerGear
  meds: InventoryItem[]
  ammo: Ammo[]
  supplies: InventoryItem[]
}

export type InventoryState = {
  backpack: InventoryItem[]
  chestRig: InventoryItem[]
  pockets: InventoryItem[]
  secureCase: InventoryItem[]
}

export type PlayerCondition = {
  health: number
  stamina: number
  bleeding: boolean
  fracture: boolean
  pain: boolean
  fatigue: boolean
  dizzy: boolean
  bodyDamage: Record<string, number>
}

export type PlayerProfile = {
  hafCoins: number
  stash: InventoryItem[]
  loadout: Loadout
  createdAt: number
  updatedAt: number
}

export type RaidStatus = 'inRaid' | 'success' | 'failed'

export type RaidSession = {
  id: string
  map: RaidMap
  position: { x: number; y: number }
  turn: number
  noise: number
  carriedWeight: number
  inventory: InventoryState
  condition: PlayerCondition
  logs: string[]
  status: RaidStatus
}

export type RaidResult = {
  status: 'success' | 'failed'
  title: string
  mapName: string
  turns: number
  loot: InventoryItem[]
  secureLoot: InventoryItem[]
  lostValue: number
  gainedValue: number
  logs: string[]
}
