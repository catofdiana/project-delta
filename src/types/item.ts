export type Rarity = '灰色' | '绿色' | '蓝色' | '紫色' | '金色' | '红色'

export type LootCategory =
  | '杂物'
  | '电子物资'
  | '军用物资'
  | '医疗物资'
  | '工业物资'
  | '情报文件'
  | '收藏品'
  | '武器'
  | '弹药'
  | '护甲'
  | '钥匙'

export type GridSize = {
  w: number
  h: number
}

export type LootItem = {
  id: string
  name: string
  category: LootCategory
  rarity: Rarity
  size: GridSize
  weight: number
  baseValue: number
  description: string
  allowedContainers: string[]
  mapBias?: string[]
  gearRef?: {
    kind: 'weapon' | 'ammo'
    id: string
  }
}

export type InventoryItem = LootItem & {
  instanceId: string
  quantity?: number
}

export type LootContainerType =
  | '电脑机箱'
  | '保险柜'
  | '大保险柜'
  | '武器箱'
  | '大武器箱'
  | '弹药箱'
  | '医疗箱'
  | '工具柜'
  | '大工具盒'
  | '行李箱'
  | '服务器机柜'
  | '医疗设备柜'

export type LootContainer = {
  id: string
  type: LootContainerType
  name: string
  searchTurns: number
  locked?: boolean
  searched?: boolean
  items: InventoryItem[]
}
