import type { Armor, BodyPart } from '../types/armor'
import type { Ammo } from '../types/weapon'
import { clamp } from '../utils/random'

export const BODY_PARTS: BodyPart[] = ['头部', '面部', '颈部', '胸部', '腹部', '左臂', '右臂', '左腿', '右腿']

export const BODY_DAMAGE_MULTIPLIER: Record<BodyPart, number> = {
  头部: 2.2,
  面部: 2,
  颈部: 1.7,
  胸部: 1.1,
  腹部: 1,
  左臂: 0.72,
  右臂: 0.72,
  左腿: 0.76,
  右腿: 0.76,
}

export const getProtectedArmor = (part: BodyPart, helmet?: Armor, bodyArmor?: Armor) => {
  if (helmet && helmet.durability > 0 && helmet.protectedParts.includes(part)) return helmet
  if (bodyArmor && bodyArmor.durability > 0 && bodyArmor.protectedParts.includes(part)) return bodyArmor
  return undefined
}

export const calculateArmorDamage = (ammo: Ammo, armor?: Armor) => {
  if (!armor || armor.durability <= 0) return { bodyRatio: ammo.fleshMultiplier, armorDamage: 0, penetrated: true }
  const delta = ammo.penetrationLevel - armor.armorLevel
  if (delta > 0) {
    return {
      bodyRatio: clamp(0.85 + delta * 0.08, 0.85, 1.2) * ammo.fleshMultiplier,
      armorDamage: Math.round(8 * ammo.armorMultiplier),
      penetrated: true,
    }
  }
  if (delta === 0) {
    return {
      bodyRatio: 0.58 * ammo.fleshMultiplier,
      armorDamage: Math.round(16 * ammo.armorMultiplier),
      penetrated: true,
    }
  }
  return {
    bodyRatio: clamp(0.22 + delta * 0.04, 0.08, 0.28) * ammo.fleshMultiplier,
    armorDamage: Math.round((18 + Math.abs(delta) * 7) * ammo.armorMultiplier),
    penetrated: false,
  }
}

export const damageArmor = (armor: Armor | undefined, damage: number) => {
  if (!armor) return undefined
  return {
    ...armor,
    durability: clamp(armor.durability - damage, 0, armor.maxDurability),
  }
}
