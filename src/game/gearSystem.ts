import { getAmmoById } from '../data/ammo'
import { WEAPONS, getWeaponById } from '../data/weapons'
import type { InventoryItem, LootItem, Rarity } from '../types/item'
import type { Loadout } from '../types/player'
import type { Ammo, Weapon } from '../types/weapon'
import { createInventoryItem } from './inventorySystem'

const weaponRarity = (value: number): Rarity => {
  if (value >= 240000) return '红色'
  if (value >= 160000) return '金色'
  if (value >= 90000) return '紫色'
  if (value >= 40000) return '蓝色'
  if (value >= 16000) return '绿色'
  return '灰色'
}

export const getWeaponFromLoot = (item: InventoryItem): Weapon | undefined => {
  if (item.gearRef?.kind === 'weapon') return getWeaponById(item.gearRef.id)
  if (item.category !== '武器') return undefined
  if (item.id.startsWith('loot-w-')) return getWeaponById(item.id.replace(/^loot-/, ''))
  const weaponName = item.name.replace(/^缴获武器：/, '').replace(/^备用武器：/, '')
  return weaponName ? WEAPONS.find((weapon) => weapon.name === weaponName) : undefined
}

export const getAmmoFromLoot = (item: InventoryItem): Ammo | undefined => {
  if (item.gearRef?.kind === 'ammo') return getAmmoById(item.gearRef.id)
  if (item.category !== '弹药') return undefined
  if (item.id.startsWith('loot-ammo-')) return getAmmoById(item.id.replace(/^loot-/, ''))
  return undefined
}

export const createWeaponLoot = (weapon: Weapon): InventoryItem => {
  const loot: LootItem = {
    id: `loot-${weapon.id}`,
    name: `备用武器：${weapon.name}`,
    category: '武器',
    rarity: weaponRarity(weapon.baseValue),
    size: weapon.category === '手枪' ? { w: 2, h: 1 } : { w: 3, h: 2 },
    weight: weapon.weight,
    baseValue: Math.round(weapon.baseValue * 0.72),
    description: `${weapon.name} 可重新装备或出售。`,
    allowedContainers: ['武器箱', '大武器箱'],
    gearRef: { kind: 'weapon', id: weapon.id },
  }
  return createInventoryItem(loot)
}

export const preferredWeaponSlots = (weapon: Weapon, loadout: Loadout): Array<'primary1' | 'primary2' | 'pistol'> => {
  if (weapon.category === '手枪') return ['pistol']
  return loadout.primary1 ? ['primary2', 'primary1'] : ['primary1', 'primary2']
}

export const equipWeaponInLoadout = (
  loadout: Loadout,
  weapon: Weapon,
  preferredSlot?: 'primary1' | 'primary2' | 'pistol',
): { loadout: Loadout; replaced?: Weapon; slot: 'primary1' | 'primary2' | 'pistol' } => {
  const slots = preferredSlot ? [preferredSlot] : preferredWeaponSlots(weapon, loadout)
  const slot = slots[0]
  return {
    slot,
    replaced: loadout[slot],
    loadout: {
      ...loadout,
      [slot]: weapon,
    },
  }
}
