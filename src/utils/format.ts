import type { Rarity } from '../types/item'

export const formatCoins = (value: number) => `${Math.round(value).toLocaleString('zh-CN')} 哈夫币`

export const formatWeight = (value: number) => `${value.toFixed(1)} kg`

export const rarityClass = (rarity: Rarity) => `rarity-${rarity}`

export const rarityOrder: Record<Rarity, number> = {
  灰色: 0,
  绿色: 1,
  蓝色: 2,
  紫色: 3,
  金色: 4,
  红色: 5,
}

export const cellLegend: Record<string, string> = {
  empty: '·',
  road: '=',
  building: '楼',
  cover: '掩',
  loot: '搜',
  highValueLoot: '金',
  weaponCache: '武',
  medical: '医',
  office: '办',
  serverRoom: '服',
  safeRoom: '保',
  enemyPatrol: '巡',
  sniperZone: '狙',
  bossArea: '首',
  danger: '险',
  extraction: '撤',
  lockedRoom: '锁',
  unknown: '?',
}
