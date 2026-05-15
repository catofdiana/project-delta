import { BASIC_KIT_PRICE, BASIC_SHOP } from '../data/traders'
import type { InventoryItem } from '../types/item'
import type { Loadout, PlayerProfile } from '../types/player'
import { inventoryValue } from './inventorySystem'

export const calculateGearValue = (loadout: Loadout) => {
  const weaponValue = (loadout.primary1?.baseValue ?? 0) + (loadout.primary2?.baseValue ?? 0) + (loadout.pistol?.baseValue ?? 0)
  const armorValue = (loadout.helmet?.baseValue ?? 0) + (loadout.bodyArmor?.baseValue ?? 0)
  const containerValue = (loadout.chestRig?.baseValue ?? 0) + (loadout.backpack?.baseValue ?? 0) + (loadout.secureCase?.baseValue ?? 0)
  const ammoValue = loadout.ammo.reduce((sum, ammo) => sum + ammo.baseValue * 30, 0)
  const medsValue = inventoryValue(loadout.meds)
  const suppliesValue = inventoryValue(loadout.supplies)
  return weaponValue + armorValue + containerValue + ammoValue + medsValue + suppliesValue
}

export const calculateStashValue = (items: InventoryItem[]) => inventoryValue(items)

export const sellAllStash = (profile: PlayerProfile): PlayerProfile => {
  const payout = Math.round(calculateStashValue(profile.stash) * 0.72)
  return {
    ...profile,
    hafCoins: profile.hafCoins + payout,
    stash: [],
    updatedAt: Date.now(),
  }
}

export const purchaseBasicKit = (profile: PlayerProfile): { profile: PlayerProfile; ok: boolean; message: string } => {
  if (profile.hafCoins < BASIC_KIT_PRICE) {
    return { profile, ok: false, message: `哈夫币不足，需要 ${BASIC_KIT_PRICE.toLocaleString('zh-CN')}。` }
  }
  return {
    ok: true,
    message: '已购买基础装备包：M4A1、安保头盔、警用防弹衣、轻型背包、简易胸挂和安全箱 Alpha。',
    profile: {
      ...profile,
      hafCoins: profile.hafCoins - BASIC_KIT_PRICE,
      loadout: {
        ...profile.loadout,
        primary1: BASIC_SHOP.weapons.find((weapon) => weapon.id === 'w-m4a1'),
        pistol: BASIC_SHOP.weapons.find((weapon) => weapon.id === 'w-9mm-pistol'),
        helmet: BASIC_SHOP.helmets.find((helmet) => helmet.id === 'helmet-l2-security'),
        bodyArmor: BASIC_SHOP.armors.find((armor) => armor.id === 'armor-l2-police'),
        backpack: BASIC_SHOP.containers.find((container) => container.id === 'bag-field-12'),
        chestRig: BASIC_SHOP.containers.find((container) => container.id === 'rig-basic-8'),
        secureCase: BASIC_SHOP.containers.find((container) => container.id === 'case-alpha') ?? profile.loadout.secureCase,
        ammo: BASIC_SHOP.ammo.filter((ammo) => ammo.id === 'ammo-556-m855'),
      },
      updatedAt: Date.now(),
    },
  }
}
