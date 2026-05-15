import type { LootContainer } from './item'

export type RaidDifficulty = '普通' | '机密' | '绝密'

export type RaidMap = {
  id: string
  name: string
  difficulty: RaidDifficulty
  size: { w: number; h: number }
  timeLimit: number
  recommendedGearValue: number
  enemyDensity: number
  lootDensity: number
  highValueLootRate: number
  extractionCount: number
  bossAreas: string[]
  highValueAreas: string[]
  description: string
  locked?: boolean
}

export type CellType =
  | 'empty'
  | 'road'
  | 'building'
  | 'cover'
  | 'loot'
  | 'highValueLoot'
  | 'weaponCache'
  | 'medical'
  | 'office'
  | 'serverRoom'
  | 'safeRoom'
  | 'enemyPatrol'
  | 'sniperZone'
  | 'bossArea'
  | 'danger'
  | 'extraction'
  | 'lockedRoom'
  | 'unknown'

export type ExtractionType = '固定撤离点' | '条件撤离点' | '付费撤离点' | '丢包撤离点' | '延迟撤离点'

export type ExtractionPoint = {
  id: string
  name: string
  type: ExtractionType
  position: Position
  discovered: boolean
  waitTurns: number
  remainingWait?: number
  cost?: number
  needsKey?: string
  maxWeight?: number
  dropBackpack?: boolean
  description: string
}

export type Position = {
  x: number
  y: number
}

export type MapCell = {
  id: string
  type: CellType
  areaName: string
  explored: boolean
  dangerLevel: number
  lootContainer?: LootContainer
  extractionId?: string
  note?: string
}

export type GeneratedRaidMap = {
  template: RaidMap
  cells: MapCell[][]
  spawn: Position
  extractions: ExtractionPoint[]
}
