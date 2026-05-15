import type { ContainerGear } from '../types/armor'
import type { InventoryItem, LootItem } from '../types/item'
import type { InventoryState, Loadout } from '../types/player'
import { randomId } from '../utils/random'

export type InventoryTarget = keyof InventoryState

export const createInventoryItem = (item: LootItem): InventoryItem => ({
  ...item,
  instanceId: randomId(item.id),
})

export const gridSlots = (gear?: ContainerGear) => (gear ? gear.gridSize.w * gear.gridSize.h : 0)

export const itemSlots = (item: Pick<LootItem, 'size'>) => item.size.w * item.size.h

export const usedSlots = (items: InventoryItem[]) => items.reduce((sum, item) => sum + itemSlots(item), 0)

export const totalWeight = (items: InventoryItem[]) => items.reduce((sum, item) => sum + item.weight, 0)

export const inventoryValue = (items: InventoryItem[]) => items.reduce((sum, item) => sum + item.baseValue, 0)

export const loadoutInventoryWeight = (loadout: Loadout) =>
  totalWeight([...loadout.meds, ...loadout.supplies]) + loadout.ammo.length * 0.6

export const getCapacityForTarget = (target: InventoryTarget, loadout: Loadout) => {
  if (target === 'backpack') return { slots: gridSlots(loadout.backpack), weightLimit: loadout.backpack?.weightLimit ?? 0 }
  if (target === 'chestRig') return { slots: gridSlots(loadout.chestRig), weightLimit: loadout.chestRig?.weightLimit ?? 0 }
  if (target === 'secureCase') return { slots: gridSlots(loadout.secureCase), weightLimit: Number.POSITIVE_INFINITY }
  return { slots: 4, weightLimit: 8 }
}

export const canPlaceItem = (
  inventory: InventoryState,
  target: InventoryTarget,
  item: InventoryItem,
  loadout: Loadout,
): { ok: boolean; reason?: string } => {
  const capacity = getCapacityForTarget(target, loadout)
  if (capacity.slots <= 0) return { ok: false, reason: '没有装备对应容器。' }
  const current = inventory[target]
  if (usedSlots(current) + itemSlots(item) > capacity.slots) {
    return { ok: false, reason: `${containerLabel(target)}空间不足。` }
  }
  if (totalWeight(current) + item.weight > capacity.weightLimit) {
    return { ok: false, reason: `${containerLabel(target)}负重超限。` }
  }
  return { ok: true }
}

export const addItemToTarget = (
  inventory: InventoryState,
  target: InventoryTarget,
  item: InventoryItem,
  loadout: Loadout,
): { inventory: InventoryState; ok: boolean; reason?: string } => {
  const check = canPlaceItem(inventory, target, item, loadout)
  if (!check.ok) return { inventory, ok: false, reason: check.reason }
  return {
    ok: true,
    inventory: {
      ...inventory,
      [target]: [...inventory[target], item],
    },
  }
}

export const moveItemToTarget = (
  inventory: InventoryState,
  from: InventoryTarget,
  to: InventoryTarget,
  item: InventoryItem,
  loadout: Loadout,
): { inventory: InventoryState; ok: boolean; reason?: string } => {
  if (from === to) return { inventory, ok: false, reason: `物品已经在${containerLabel(to)}。` }
  if (!inventory[from].some((current) => current.instanceId === item.instanceId)) {
    return { inventory, ok: false, reason: '没有找到要移动的物品。' }
  }
  const withoutItem = {
    ...inventory,
    [from]: inventory[from].filter((current) => current.instanceId !== item.instanceId),
  }
  const result = addItemToTarget(withoutItem, to, item, loadout)
  if (!result.ok) return { inventory, ok: false, reason: result.reason }
  return result
}

export const dropItemFromInventory = (
  inventory: InventoryState,
  target: InventoryTarget,
  instanceId: string,
): { inventory: InventoryState; ok: boolean; reason?: string } => {
  if (!inventory[target].some((item) => item.instanceId === instanceId)) {
    return { inventory, ok: false, reason: '没有找到要丢弃的物品。' }
  }
  return {
    ok: true,
    inventory: {
      ...inventory,
      [target]: inventory[target].filter((item) => item.instanceId !== instanceId),
    },
  }
}

export const autoAddItem = (
  inventory: InventoryState,
  item: InventoryItem,
  loadout: Loadout,
): { inventory: InventoryState; ok: boolean; target?: InventoryTarget; reason?: string } => {
  const priority: InventoryTarget[] =
    item.rarity === '红色' || item.rarity === '金色' ? ['secureCase', 'backpack', 'chestRig', 'pockets'] : ['backpack', 'chestRig', 'pockets', 'secureCase']
  const failures: string[] = []
  for (const target of priority) {
    const result = addItemToTarget(inventory, target, item, loadout)
    if (result.ok) return { ...result, target }
    if (result.reason) failures.push(result.reason)
  }
  return { inventory, ok: false, reason: failures[0] ?? '没有可用空间。' }
}

export const removeItemFromInventory = (inventory: InventoryState, instanceId: string): InventoryState => ({
  backpack: inventory.backpack.filter((item) => item.instanceId !== instanceId),
  chestRig: inventory.chestRig.filter((item) => item.instanceId !== instanceId),
  pockets: inventory.pockets.filter((item) => item.instanceId !== instanceId),
  secureCase: inventory.secureCase.filter((item) => item.instanceId !== instanceId),
})

export const allRaidItems = (inventory: InventoryState) => [
  ...inventory.backpack,
  ...inventory.chestRig,
  ...inventory.pockets,
  ...inventory.secureCase,
]

export const nonSecureRaidItems = (inventory: InventoryState) => [...inventory.backpack, ...inventory.chestRig, ...inventory.pockets]

export const secureRaidItems = (inventory: InventoryState) => inventory.secureCase

export const containerLabel = (target: InventoryTarget) => {
  if (target === 'backpack') return '背包'
  if (target === 'chestRig') return '胸挂'
  if (target === 'secureCase') return '安全箱'
  return '口袋'
}
