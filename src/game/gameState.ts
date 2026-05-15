import { AMMO_ITEMS } from '../data/ammo'
import { BODY_ARMORS, HELMETS } from '../data/armor'
import { CONTAINER_GEAR } from '../data/containers'
import { LOOT_ITEMS } from '../data/lootItems'
import { getMapById } from '../data/maps'
import { WEAPONS } from '../data/weapons'
import type { GeneratedRaidMap, MapCell, Position, RaidMap } from '../types/map'
import type { InventoryState, Loadout, PlayerCondition, PlayerProfile, RaidResult, RaidSession } from '../types/player'
import { randomId } from '../utils/random'
import { calculateGearValue } from './economySystem'
import { createInventoryItem, inventoryValue, nonSecureRaidItems, secureRaidItems, totalWeight } from './inventorySystem'
import { generateRaidMap, revealAround } from './mapGenerator'

const byId = <T extends { id: string }>(items: T[], id: string) => items.find((item) => item.id === id)

export type RaidRuntime = {
  session: RaidSession
  generatedMap: GeneratedRaidMap
  loadout: Loadout
}

export const createDefaultCondition = (): PlayerCondition => ({
  health: 100,
  stamina: 100,
  bleeding: false,
  fracture: false,
  pain: false,
  fatigue: false,
  dizzy: false,
  bodyDamage: {
    头部: 0,
    面部: 0,
    颈部: 0,
    胸部: 0,
    腹部: 0,
    左臂: 0,
    右臂: 0,
    左腿: 0,
    右腿: 0,
  },
})

export const createDefaultInventory = (): InventoryState => ({
  backpack: [],
  chestRig: [],
  pockets: [],
  secureCase: [],
})

export const createDefaultLoadout = (): Loadout => ({
  primary1: byId(WEAPONS, 'w-m4a1'),
  primary2: undefined,
  pistol: byId(WEAPONS, 'w-9mm-pistol'),
  helmet: byId(HELMETS, 'helmet-l2-security'),
  bodyArmor: byId(BODY_ARMORS, 'armor-l2-police'),
  chestRig: byId(CONTAINER_GEAR, 'rig-basic-8'),
  backpack: byId(CONTAINER_GEAR, 'bag-field-12'),
  secureCase: byId(CONTAINER_GEAR, 'case-alpha'),
  meds: ['med-bandage', 'med-simple-kit', 'med-painkiller']
    .map((id) => byId(LOOT_ITEMS, id))
    .filter(Boolean)
    .map((item) => createInventoryItem(item!)),
  ammo: AMMO_ITEMS.filter((ammo) => ammo.id === 'ammo-556-m855'),
  supplies: ['junk-energy-bar'].map((id) => byId(LOOT_ITEMS, id)).filter(Boolean).map((item) => createInventoryItem(item!)),
})

export const createDefaultProfile = (): PlayerProfile => ({
  hafCoins: 180000,
  stash: ['junk-cash-roll', 'ele-ssd', 'ind-bearing', 'med-advanced-kit']
    .map((id) => byId(LOOT_ITEMS, id))
    .filter(Boolean)
    .map((item) => createInventoryItem(item!)),
  loadout: createDefaultLoadout(),
  createdAt: Date.now(),
  updatedAt: Date.now(),
})

export const startRaid = (profile: PlayerProfile, mapId: string): RaidRuntime => {
  const map = getMapById(mapId)
  if (!map) throw new Error(`未知地图：${mapId}`)
  if (map.locked) throw new Error(`${map.name} 暂未开放。`)
  const generatedMap = generateRaidMap(map)
  const session: RaidSession = {
    id: randomId('raid'),
    map,
    position: generatedMap.spawn,
    turn: 1,
    noise: 0,
    carriedWeight: 0,
    inventory: createDefaultInventory(),
    condition: createDefaultCondition(),
    logs: [`进入 ${map.name}，本局时间限制 ${map.timeLimit} 回合。`, '目标：搜索物资，避免过度交战，在撤离点完成撤离。'],
    status: 'inRaid',
  }
  return {
    session,
    generatedMap,
    loadout: {
      ...profile.loadout,
      helmet: profile.loadout.helmet ? { ...profile.loadout.helmet } : undefined,
      bodyArmor: profile.loadout.bodyArmor ? { ...profile.loadout.bodyArmor } : undefined,
      meds: [...profile.loadout.meds],
      supplies: [...profile.loadout.supplies],
      ammo: [...profile.loadout.ammo],
    },
  }
}

export const getCellAt = (generatedMap: GeneratedRaidMap, position: Position): MapCell | undefined => generatedMap.cells[position.y]?.[position.x]

export const moveInMap = (
  runtime: RaidRuntime,
  direction: 'up' | 'down' | 'left' | 'right',
): { runtime: RaidRuntime; moved: boolean; logs: string[] } => {
  const delta =
    direction === 'up'
      ? { x: 0, y: -1 }
      : direction === 'down'
        ? { x: 0, y: 1 }
        : direction === 'left'
          ? { x: -1, y: 0 }
          : { x: 1, y: 0 }
  const next = {
    x: runtime.session.position.x + delta.x,
    y: runtime.session.position.y + delta.y,
  }
  const map = runtime.generatedMap.template
  if (next.x < 0 || next.y < 0 || next.x >= map.size.w || next.y >= map.size.h) {
    return { runtime, moved: false, logs: ['地图边界无法继续移动。'] }
  }
  const cell = getCellAt(runtime.generatedMap, next)
  if (!cell) return { runtime, moved: false, logs: ['无法移动到未知区域。'] }
  const weight = totalWeight([
    ...runtime.session.inventory.backpack,
    ...runtime.session.inventory.chestRig,
    ...runtime.session.inventory.pockets,
    ...runtime.session.inventory.secureCase,
  ])
  const staminaCost = Math.max(3, 5 + Math.floor(weight / 9) + (runtime.loadout.bodyArmor?.movePenalty ?? 0) / 4)
  const nextCondition = {
    ...runtime.session.condition,
    stamina: Math.max(0, runtime.session.condition.stamina - staminaCost),
    fatigue: runtime.session.condition.fatigue || runtime.session.condition.stamina - staminaCost < 18,
  }
  const generatedMap = {
    ...runtime.generatedMap,
    cells: revealAround(runtime.generatedMap.cells, next, 1),
    extractions: runtime.generatedMap.extractions.map((extraction) =>
      Math.abs(extraction.position.x - next.x) <= 1 && Math.abs(extraction.position.y - next.y) <= 1 ? { ...extraction, discovered: true } : extraction,
    ),
  }
  const entered = getCellAt(generatedMap, next)
  const logs = [`移动到 ${entered?.areaName ?? '未知区域'}。`]
  if (entered?.note) logs.push(entered.note)
  if (entered && ['highValueLoot', 'serverRoom', 'safeRoom', 'bossArea', 'lockedRoom'].includes(entered.type)) {
    logs.push('高价值区域：物资价值更高，但敌人和狙击风险也会上升。')
  }
  return {
    moved: true,
    logs,
    runtime: {
      ...runtime,
      generatedMap,
      session: {
        ...runtime.session,
        position: next,
        turn: runtime.session.turn + 1,
        condition: nextCondition,
        noise: runtime.session.noise,
        carriedWeight: weight,
        logs: [...runtime.session.logs, ...logs].slice(-120),
      },
    },
  }
}

export const createRaidResult = (runtime: RaidRuntime, status: 'success' | 'failed', logs: string[]): RaidResult => {
  const nonSecure = nonSecureRaidItems(runtime.session.inventory)
  const secure = secureRaidItems(runtime.session.inventory)
  const successLoot = status === 'success' ? [...nonSecure, ...secure] : []
  const secureLoot = status === 'failed' ? secure : []
  const gainedValue = inventoryValue(status === 'success' ? successLoot : secureLoot)
  const lostValue = status === 'failed' ? calculateGearValue(runtime.loadout) + inventoryValue(nonSecure) : 0
  return {
    status,
    title: status === 'success' ? '撤离成功' : '行动失败',
    mapName: runtime.session.map.name,
    turns: runtime.session.turn,
    loot: successLoot,
    secureLoot,
    lostValue,
    gainedValue,
    logs,
  }
}

export const applyRaidResult = (profile: PlayerProfile, runtime: RaidRuntime, result: RaidResult): PlayerProfile => {
  const now = Date.now()
  if (result.status === 'success') {
    return {
      ...profile,
      stash: [...profile.stash, ...result.loot],
      loadout: runtime.loadout,
      updatedAt: now,
    }
  }
  return {
    ...profile,
    stash: [...profile.stash, ...result.secureLoot],
    loadout: {
      ...createDefaultLoadout(),
      primary1: undefined,
      primary2: undefined,
      pistol: undefined,
      helmet: undefined,
      bodyArmor: undefined,
      backpack: undefined,
      chestRig: undefined,
      secureCase: profile.loadout.secureCase,
      meds: [],
      ammo: [],
      supplies: [],
    },
    updatedAt: now,
  }
}

export const isOutOfTime = (runtime: RaidRuntime) => runtime.session.turn > runtime.session.map.timeLimit
