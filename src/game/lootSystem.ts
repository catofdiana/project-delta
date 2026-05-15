import { AMMO_ITEMS } from '../data/ammo'
import { LOOT_ITEMS } from '../data/lootItems'
import { WEAPONS } from '../data/weapons'
import type { LootContainer, LootContainerType, LootItem, Rarity } from '../types/item'
import type { RaidMap } from '../types/map'
import { chance, pickOne, randomId, weightedPick } from '../utils/random'
import { createInventoryItem } from './inventorySystem'

const rarityWeights: Record<Rarity, number> = {
  灰色: 34,
  绿色: 30,
  蓝色: 20,
  紫色: 10,
  金色: 5,
  红色: 1,
}

const highValueWeights: Record<Rarity, number> = {
  灰色: 8,
  绿色: 16,
  蓝色: 28,
  紫色: 24,
  金色: 18,
  红色: 6,
}

const containerConfig: Record<LootContainerType, { turns: number; count: [number, number]; locked?: boolean; weaponChance?: number }> = {
  电脑机箱: { turns: 1, count: [1, 3] },
  保险柜: { turns: 2, count: [1, 3] },
  大保险柜: { turns: 3, count: [2, 5], locked: true },
  武器箱: { turns: 2, count: [1, 3], weaponChance: 0.28 },
  大武器箱: { turns: 3, count: [2, 5], weaponChance: 0.46 },
  弹药箱: { turns: 1, count: [2, 4], weaponChance: 0.1 },
  医疗箱: { turns: 1, count: [1, 4] },
  工具柜: { turns: 1, count: [1, 4] },
  大工具盒: { turns: 2, count: [2, 5] },
  行李箱: { turns: 1, count: [1, 3] },
  服务器机柜: { turns: 2, count: [2, 5] },
  医疗设备柜: { turns: 2, count: [2, 5] },
}

export const getContainerConfig = (type: LootContainerType) => containerConfig[type]

const rollCount = ([min, max]: [number, number]) => min + Math.floor(Math.random() * (max - min + 1))

const rollRarity = (highValue: boolean, map: RaidMap): Rarity => {
  const weights = highValue || chance(map.highValueLootRate) ? highValueWeights : rarityWeights
  return weightedPick(
    (Object.entries(weights) as Array<[Rarity, number]>).map(([rarity, weight]) => ({
      rarity,
      weight,
    })),
  ).rarity
}

const syntheticWeaponLoot = (map: RaidMap, highValue: boolean): LootItem => {
  const pool = WEAPONS.filter((weapon) => (highValue ? weapon.baseValue >= 90000 : weapon.baseValue <= 140000))
  const weapon = pickOne(pool.length ? pool : WEAPONS)
  const rarity: Rarity = weapon.baseValue > 180000 ? '金色' : weapon.baseValue > 90000 ? '紫色' : '蓝色'
  return {
    id: `loot-${weapon.id}`,
    name: `缴获武器：${weapon.name}`,
    category: '武器',
    rarity,
    size: weapon.category === '手枪' ? { w: 2, h: 1 } : { w: 3, h: 2 },
    weight: weapon.weight,
    baseValue: Math.round(weapon.baseValue * 0.72),
    allowedContainers: ['武器箱', '大武器箱'],
    description: `${map.name} 中发现的可带出武器。`,
    gearRef: { kind: 'weapon', id: weapon.id },
  }
}

const syntheticAmmoLoot = (highValue: boolean): LootItem => {
  const pool = AMMO_ITEMS.filter((ammo) => (highValue ? ammo.penetrationLevel >= 5 : ammo.penetrationLevel <= 5))
  const ammo = pickOne(pool.length ? pool : AMMO_ITEMS)
  return {
    id: `loot-${ammo.id}`,
    name: `弹药包：${ammo.name}`,
    category: '弹药',
    rarity: ammo.rarity,
    size: { w: 1, h: 1 },
    weight: 0.6,
    baseValue: ammo.baseValue * 20,
    allowedContainers: ['弹药箱', '武器箱', '大武器箱'],
    description: `一组 ${ammo.caliber} 弹药。`,
    gearRef: { kind: 'ammo', id: ammo.id },
  }
}

export const pickLootItem = (containerType: LootContainerType, map: RaidMap, highValue = false): LootItem => {
  const config = containerConfig[containerType]
  if (config.weaponChance && chance(config.weaponChance)) {
    return chance(0.38) ? syntheticAmmoLoot(highValue) : syntheticWeaponLoot(map, highValue)
  }
  if (containerType === '弹药箱') return syntheticAmmoLoot(highValue)

  const rarity = rollRarity(highValue, map)
  const candidates = LOOT_ITEMS.filter((item) => {
    const containerOk = item.allowedContainers.includes(containerType)
    const rarityOk = item.rarity === rarity || (highValue && ['紫色', '金色', '红色'].includes(item.rarity))
    const mapOk = !item.mapBias || item.mapBias.includes(map.name) || chance(0.24)
    return containerOk && rarityOk && mapOk
  })
  if (candidates.length) return pickOne(candidates)

  const fallback = LOOT_ITEMS.filter((item) => item.allowedContainers.includes(containerType))
  return pickOne(fallback.length ? fallback : LOOT_ITEMS)
}

export const createLootContainer = (type: LootContainerType, map: RaidMap, highValue = false): LootContainer => {
  const config = containerConfig[type]
  const itemCount = rollCount(config.count)
  const items = Array.from({ length: itemCount }, () => createInventoryItem(pickLootItem(type, map, highValue)))
  return {
    id: randomId('container'),
    type,
    name: type,
    searchTurns: config.turns,
    locked: config.locked && chance(highValue ? 0.7 : 0.35),
    searched: false,
    items,
  }
}
