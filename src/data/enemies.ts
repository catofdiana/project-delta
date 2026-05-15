import { AMMO_ITEMS } from './ammo'
import { ARMOR_ITEMS } from './armor'
import { WEAPONS } from './weapons'
import type { Enemy, EnemyType } from '../types/combat'

const weaponById = (id: string) => WEAPONS.find((weapon) => weapon.id === id) ?? WEAPONS[0]
const ammoById = (id: string) => AMMO_ITEMS.find((ammo) => ammo.id === id) ?? AMMO_ITEMS[0]
const armorById = (id: string) => ARMOR_ITEMS.find((armor) => armor.id === id)

const enemy = (
  id: string,
  name: string,
  type: EnemyType,
  health: number,
  armorLevel: number,
  accuracy: number,
  aggression: number,
  weaponId: string,
  ammoId: string,
  lootValue: number,
  description: string,
  armorId?: string,
): Enemy => ({
  id,
  name,
  type,
  health,
  maxHealth: health,
  armorLevel,
  accuracy,
  aggression,
  weapon: weaponById(weaponId),
  ammo: ammoById(ammoId),
  armor: armorId ? armorById(armorId) : undefined,
  lootValue,
  description,
})

export const ENEMY_TEMPLATES: Enemy[] = [
  enemy('enemy-patrol', '普通巡逻兵', '普通巡逻兵', 65, 1, 42, 38, 'w-9mm-pistol', 'ammo-9x19-fmj', 6000, '低威胁巡逻单位。', 'armor-l1-soft'),
  enemy('enemy-guard', '装备兵', '装备兵', 80, 2, 50, 50, 'w-aks74', 'ammo-545-bp', 18000, '有基础步枪和护甲。', 'armor-l2-police'),
  enemy('enemy-elite', '精英兵', '精英兵', 100, 4, 62, 68, 'w-m4a1', 'ammo-556-m855', 48000, '机密图常见精英单位。', 'armor-l4-combat'),
  enemy('enemy-sniper', '狙击手', '狙击手', 78, 2, 74, 58, 'w-svd', 'ammo-76254r-lps', 52000, '远距离命中率高。', 'armor-l2-trooper'),
  enemy('enemy-medic', '医疗兵', '医疗兵', 76, 2, 48, 42, 'w-mp5', 'ammo-9x19-fmj', 22000, '携带医疗补给，威胁较低。', 'armor-l2-police'),
  enemy('enemy-heavy', '重甲兵', '重甲兵', 130, 5, 56, 74, 'w-pkm', 'ammo-76254r-lps', 88000, '护甲高，压制力强。', 'armor-l5-heavy'),
  enemy('enemy-squad', '敌对小队成员', '敌对小队成员', 105, 4, 66, 78, 'w-k416', 'ammo-556-m995', 96000, '模拟敌对玩家小队成员。', 'armor-l4-guard'),
  enemy('enemy-boss', '区域首领', '区域首领', 170, 6, 72, 86, 'w-m7', 'ammo-76251-m61', 180000, '首领级目标，风险和收益都很高。', 'armor-l6-command'),
]
