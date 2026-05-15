import type { ExtractionPoint, Position } from '../types/map'
import type { InventoryState, Loadout } from '../types/player'
import { allRaidItems, totalWeight } from './inventorySystem'

export const getExtractionAt = (extractions: ExtractionPoint[], position: Position) =>
  extractions.find((point) => point.position.x === position.x && point.position.y === position.y)

export const carriedLootWeight = (inventory: InventoryState) => totalWeight(allRaidItems(inventory))

export const checkExtraction = (
  extraction: ExtractionPoint,
  inventory: InventoryState,
  loadout: Loadout,
  hafCoins: number,
): { ok: boolean; reason?: string } => {
  const items = allRaidItems(inventory)
  if (extraction.cost && hafCoins < extraction.cost) return { ok: false, reason: `需要支付 ${extraction.cost.toLocaleString('zh-CN')} 哈夫币。` }
  if (extraction.needsKey && !items.some((item) => item.id === extraction.needsKey)) {
    return { ok: false, reason: `需要携带 ${extraction.needsKey} 对应钥匙或门卡。` }
  }
  if (extraction.maxWeight && carriedLootWeight(inventory) + (loadout.backpack?.weightLimit ? 0 : 0) > extraction.maxWeight) {
    return { ok: false, reason: `负重需要不超过 ${extraction.maxWeight}kg。` }
  }
  return { ok: true }
}

export const applyExtractionCost = (hafCoins: number, extraction: ExtractionPoint) => hafCoins - (extraction.cost ?? 0)

export const applyDropBackpackRule = (inventory: InventoryState, extraction: ExtractionPoint): InventoryState => {
  if (!extraction.dropBackpack) return inventory
  return {
    ...inventory,
    backpack: [],
  }
}
