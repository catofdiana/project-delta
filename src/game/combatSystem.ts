import { ENEMY_TEMPLATES } from '../data/enemies'
import type { Armor, BodyPart } from '../types/armor'
import type { CombatAction, CombatState, Enemy } from '../types/combat'
import type { MapCell, RaidMap } from '../types/map'
import type { InventoryState, Loadout, PlayerCondition } from '../types/player'
import { calculateArmorDamage, damageArmor, getProtectedArmor, BODY_DAMAGE_MULTIPLIER, BODY_PARTS } from './armorSystem'
import { removeItemFromInventory, type InventoryTarget } from './inventorySystem'
import { chance, clamp, pickOne, randomId } from '../utils/random'
import type { Ammo, Weapon } from '../types/weapon'

export type CombatResolution = {
  combat?: CombatState
  condition: PlayerCondition
  loadout: Loadout
  inventory?: InventoryState
  noise: number
  logs: string[]
  defeatedEnemy?: boolean
  defeatedPlayer?: boolean
  escaped?: boolean
}

const difficultyMultiplier = (map: RaidMap) => (map.difficulty === '绝密' ? 1.28 : map.difficulty === '机密' ? 1.12 : 1)

const selectEnemyPool = (cell: MapCell, map: RaidMap) => {
  if (cell.type === 'bossArea') return ENEMY_TEMPLATES.filter((enemy) => ['区域首领', '重甲兵', '敌对小队成员'].includes(enemy.type))
  if (cell.type === 'sniperZone') return ENEMY_TEMPLATES.filter((enemy) => enemy.type === '狙击手' || enemy.type === '精英兵')
  if (cell.type === 'enemyPatrol' || cell.type === 'danger') return ENEMY_TEMPLATES.filter((enemy) => enemy.type !== '区域首领')
  if (map.difficulty === '绝密') return ENEMY_TEMPLATES.filter((enemy) => ['精英兵', '重甲兵', '敌对小队成员'].includes(enemy.type))
  if (map.difficulty === '机密') return ENEMY_TEMPLATES.filter((enemy) => ['装备兵', '精英兵', '医疗兵', '敌对小队成员'].includes(enemy.type))
  return ENEMY_TEMPLATES.filter((enemy) => ['普通巡逻兵', '装备兵', '医疗兵'].includes(enemy.type))
}

const cloneEnemy = (enemy: Enemy, map: RaidMap): Enemy => {
  const multiplier = difficultyMultiplier(map)
  return {
    ...enemy,
    id: randomId(enemy.id),
    health: Math.round(enemy.health * multiplier),
    maxHealth: Math.round(enemy.maxHealth * multiplier),
    accuracy: Math.round(enemy.accuracy * multiplier),
    aggression: Math.round(enemy.aggression * multiplier),
    armor: enemy.armor ? { ...enemy.armor } : undefined,
  }
}

export const maybeCreateEncounter = (cell: MapCell, map: RaidMap): CombatState | undefined => {
  const base = cell.type === 'bossArea' ? 0.72 : cell.type === 'enemyPatrol' ? 0.58 : cell.type === 'sniperZone' ? 0.46 : cell.dangerLevel * 0.45
  const probability = clamp(base + map.enemyDensity * 0.12, 0.05, 0.9)
  if (!chance(probability)) return undefined
  const pool = selectEnemyPool(cell, map)
  return {
    enemy: cloneEnemy(pickOne(pool.length ? pool : ENEMY_TEMPLATES), map),
    distance: cell.type === 'sniperZone' ? 150 : 25 + Math.round(Math.random() * 90),
    inCover: cell.type === 'cover',
    round: 1,
    lastMessage: `遭遇 ${cell.areaName} 的敌人。`,
  }
}

export const getActiveWeapon = (loadout: Loadout): Weapon | undefined => loadout.primary1 ?? loadout.primary2 ?? loadout.pistol

export const getActiveAmmo = (loadout: Loadout, weapon?: Weapon): Ammo | undefined => {
  if (!weapon) return undefined
  return loadout.ammo.find((ammo) => weapon.compatibleAmmo.includes(ammo.id))
}

const hitChance = (weapon: Weapon, distance: number, action: CombatAction, inCover: boolean) => {
  const rangePenalty = Math.max(0, distance - weapon.effectiveRange) * 0.22
  const recoilPenalty = action === '压制射击' ? weapon.recoil * 0.28 : weapon.recoil * 0.12
  const actionBonus = action === '精确射击' ? 18 : action === '压制射击' ? -8 : 0
  const coverPenalty = inCover ? 12 : 0
  return clamp((weapon.accuracy + weapon.handling * 0.25 + actionBonus - rangePenalty - recoilPenalty - coverPenalty) / 100, 0.08, 0.92)
}

const enemyHitChance = (enemy: Enemy, distance: number, playerInCover: boolean) => {
  const rangePenalty = Math.max(0, distance - enemy.weapon.effectiveRange) * 0.18
  const coverPenalty = playerInCover ? 24 : 0
  return clamp((enemy.accuracy + enemy.weapon.accuracy * 0.25 - rangePenalty - enemy.weapon.recoil * 0.12 - coverPenalty) / 100, 0.05, 0.86)
}

const chooseBodyPart = (): BodyPart => {
  const roll = Math.random()
  if (roll < 0.08) return pickOne(['头部', '面部'])
  if (roll < 0.16) return '颈部'
  if (roll < 0.48) return '胸部'
  if (roll < 0.64) return '腹部'
  if (roll < 0.82) return pickOne(['左臂', '右臂'])
  return pickOne(['左腿', '右腿'])
}

const applyShotToEnemy = (enemy: Enemy, weapon: Weapon, ammo: Ammo, action: CombatAction) => {
  const part = chooseBodyPart()
  const armor = enemy.armor
  const armorCalc = calculateArmorDamage(ammo, armor)
  const shotMultiplier = action === '精确射击' ? 1.25 : action === '压制射击' ? 0.78 : 1
  const damage = Math.round(weapon.damageBody * BODY_DAMAGE_MULTIPLIER[part] * armorCalc.bodyRatio * shotMultiplier)
  const updatedArmor = armor ? damageArmor(armor, armorCalc.armorDamage) : undefined
  return {
    enemy: {
      ...enemy,
      health: clamp(enemy.health - damage, 0, enemy.maxHealth),
      armor: updatedArmor,
    },
    damage,
    part,
    armorDamage: armorCalc.armorDamage,
    penetrated: armorCalc.penetrated,
  }
}

const applyShotToPlayer = (condition: PlayerCondition, loadout: Loadout, enemy: Enemy, playerInCover: boolean) => {
  if (!chance(enemyHitChance(enemy, 45, playerInCover))) {
    return {
      condition,
      loadout,
      logs: [`${enemy.name} 射击落空。`],
      damage: 0,
    }
  }

  const part = chooseBodyPart()
  const protectedArmor = getProtectedArmor(part, loadout.helmet, loadout.bodyArmor)
  const armorCalc = calculateArmorDamage(enemy.ammo, protectedArmor)
  const damage = Math.round(enemy.weapon.damageBody * BODY_DAMAGE_MULTIPLIER[part] * armorCalc.bodyRatio)
  let helmet = loadout.helmet
  let bodyArmor = loadout.bodyArmor
  const logs: string[] = []
  if (protectedArmor) {
    const damaged = damageArmor(protectedArmor, armorCalc.armorDamage)
    if (protectedArmor.slot === '头盔') helmet = damaged
    if (protectedArmor.slot === '护甲') bodyArmor = damaged
    logs.push(`${protectedArmor.name} 承受 ${armorCalc.armorDamage} 点耐久损耗。`)
    if (damaged && damaged.durability <= 0 && protectedArmor.durability > 0) {
      logs.push(`${protectedArmor.name} 已损坏，失去防护。`)
    }
  }
  const nextBodyDamage = {
    ...condition.bodyDamage,
    [part]: clamp((condition.bodyDamage[part] ?? 0) + damage, 0, 100),
  }
  const nextCondition: PlayerCondition = {
    ...condition,
    health: clamp(condition.health - damage, 0, 100),
    bleeding: condition.bleeding || damage >= 18 || (part.includes('臂') && damage >= 12),
    fracture: condition.fracture || (['左腿', '右腿', '左臂', '右臂'].includes(part) && damage >= 20),
    pain: condition.pain || damage >= 12,
    dizzy: condition.dizzy || ['头部', '面部'].includes(part),
    bodyDamage: nextBodyDamage,
  }
  logs.push(`${enemy.name} 命中你的${part}，造成 ${damage} 点伤害。`)
  return {
    condition: nextCondition,
    loadout: {
      ...loadout,
      helmet,
      bodyArmor,
    },
    logs,
    damage,
  }
}

const inventoryTargets: InventoryTarget[] = ['chestRig', 'backpack', 'pockets', 'secureCase']

const findRaidMedical = (inventory?: InventoryState) => {
  if (!inventory) return undefined
  for (const target of inventoryTargets) {
    const item = inventory[target].find((current) => current.category === '医疗物资')
    if (item) return { target, item }
  }
  return undefined
}

const useMedical = (condition: PlayerCondition, loadout: Loadout, inventory?: InventoryState) => {
  const carriedMed = loadout.meds[0]
  const raidMed = carriedMed ? undefined : findRaidMedical(inventory)
  const med = carriedMed ?? raidMed?.item
  if (!med) {
    return { condition, loadout, inventory, logs: ['没有可用医疗品。'] }
  }
  const name = med.name
  let next = { ...condition }
  if (name.includes('绷带') || name.includes('止血带')) next = { ...next, bleeding: false }
  if (name.includes('止疼')) next = { ...next, pain: false }
  if (name.includes('手术')) next = { ...next, fracture: false, pain: false }
  const heal = name.includes('高级') ? 34 : name.includes('简易') ? 18 : name.includes('强化') ? 10 : 8
  next = {
    ...next,
    health: clamp(next.health + heal, 0, 100),
    stamina: name.includes('强化') ? clamp(next.stamina + 28, 0, 100) : next.stamina,
    fatigue: name.includes('强化') ? true : next.fatigue,
  }
  return {
    condition: next,
    loadout: carriedMed ? { ...loadout, meds: loadout.meds.slice(1) } : loadout,
    inventory: raidMed ? removeItemFromInventory(inventory!, raidMed.item.instanceId) : inventory,
    logs: [`使用 ${name}，恢复 ${heal} 点生命值。`],
  }
}

export const resolveCombatAction = (
  combat: CombatState,
  action: CombatAction,
  condition: PlayerCondition,
  loadout: Loadout,
  inventory?: InventoryState,
): CombatResolution => {
  const logs: string[] = []
  let nextCombat: CombatState | undefined = { ...combat, enemy: { ...combat.enemy, armor: combat.enemy.armor ? { ...combat.enemy.armor } : undefined } }
  let nextCondition = condition
  let nextLoadout = loadout
  let nextInventory = inventory
  let playerInCover = combat.inCover

  if (action === '撤退') {
    const escapeChance = clamp(0.36 + condition.stamina / 220 - combat.enemy.aggression / 260, 0.12, 0.72)
    if (chance(escapeChance)) {
      return {
        condition: { ...condition, stamina: clamp(condition.stamina - 18, 0, 100) },
        loadout,
        inventory,
        noise: 0,
        escaped: true,
        logs: ['你脱离战斗，撤到附近掩体后。'],
      }
    }
    logs.push('撤退失败，被敌人压住位置。')
    nextCondition = { ...nextCondition, stamina: clamp(nextCondition.stamina - 12, 0, 100) }
  }

  if (action === '寻找掩体') {
    playerInCover = true
    logs.push('你找到掩体，下一轮被命中概率降低。')
    nextCondition = { ...nextCondition, stamina: clamp(nextCondition.stamina - 6, 0, 100) }
  }

  if (action === '使用医疗品') {
    const medResult = useMedical(nextCondition, nextLoadout, nextInventory)
    nextCondition = medResult.condition
    nextLoadout = medResult.loadout
    nextInventory = medResult.inventory
    logs.push(...medResult.logs)
  }

  if (action === '更换弹匣') {
    logs.push('你更换弹匣并重新整理射击姿态。')
    nextCondition = { ...nextCondition, stamina: clamp(nextCondition.stamina + 4, 0, 100) }
  }

  if (action === '投掷道具') {
    const damage = Math.round(18 + Math.random() * 24)
    nextCombat = {
      ...nextCombat,
      enemy: {
        ...nextCombat.enemy,
        health: clamp(nextCombat.enemy.health - damage, 0, nextCombat.enemy.maxHealth),
      },
    }
    logs.push(`投掷道具造成 ${damage} 点压制伤害。`)
  }

  if (['射击', '精确射击', '压制射击'].includes(action)) {
    const weapon = getActiveWeapon(nextLoadout)
    const ammo = getActiveAmmo(nextLoadout, weapon)
    if (!weapon) {
      logs.push('没有可用武器，无法射击。')
    } else if (!ammo || !weapon.compatibleAmmo.includes(ammo.id)) {
      logs.push(`${weapon.name} 没有兼容弹药，无法射击。`)
    } else {
      const shots = action === '压制射击' ? 5 : action === '精确射击' ? 1 : 2
      nextCondition = { ...nextCondition, stamina: clamp(nextCondition.stamina - (action === '精确射击' ? 7 : 10), 0, 100) }
      let hits = 0
      for (let i = 0; i < shots; i += 1) {
        if (chance(hitChance(weapon, combat.distance, action, false))) {
          hits += 1
          const shot = applyShotToEnemy(nextCombat.enemy, weapon, ammo, action)
          nextCombat = { ...nextCombat, enemy: shot.enemy }
          logs.push(`命中 ${nextCombat.enemy.name} 的${shot.part}，造成 ${shot.damage} 点伤害。`)
          if (shot.armorDamage > 0) logs.push(`敌方护甲损耗 ${shot.armorDamage} 点。`)
          if (nextCombat.enemy.health <= 0) break
        }
      }
      if (hits === 0) logs.push(`${action} 未命中。`)
    }
  }

  if (nextCombat.enemy.health <= 0) {
    return {
      combat: undefined,
      condition: nextCondition,
      loadout: nextLoadout,
      inventory: nextInventory,
      noise: 0,
      defeatedEnemy: true,
      logs: [...logs, `${nextCombat.enemy.name} 被击倒，战斗结束。`],
    }
  }

  const enemyShot = applyShotToPlayer(nextCondition, nextLoadout, nextCombat.enemy, playerInCover)
  nextCondition = enemyShot.condition
  nextLoadout = enemyShot.loadout
  logs.push(...enemyShot.logs)

  if (nextCondition.health <= 0) {
    return {
      combat: undefined,
      condition: nextCondition,
      loadout: nextLoadout,
      inventory: nextInventory,
      noise: 0,
      defeatedPlayer: true,
      logs: [...logs, '你失去行动能力，行动失败。'],
    }
  }

  return {
    combat: {
      ...nextCombat,
      inCover: playerInCover,
      round: nextCombat.round + 1,
      lastMessage: logs[logs.length - 1] ?? combat.lastMessage,
    },
    condition: nextCondition,
    loadout: nextLoadout,
    inventory: nextInventory,
    noise: 0,
    logs,
  }
}
