import { AMMO_ITEMS } from './ammo'
import { BODY_ARMORS, HELMETS } from './armor'
import { CONTAINER_GEAR } from './containers'
import { WEAPONS } from './weapons'

export const BASIC_SHOP = {
  weapons: WEAPONS.filter((weapon) => ['w-mp5', 'w-aks74', 'w-m4a1', 'w-m870', 'w-9mm-pistol'].includes(weapon.id)),
  ammo: AMMO_ITEMS.filter((ammo) => ['ammo-9x19-fmj', 'ammo-545-bp', 'ammo-556-m855', 'ammo-12g-slug'].includes(ammo.id)),
  helmets: HELMETS.filter((helmet) => ['helmet-l2-security', 'helmet-l3-tactical'].includes(helmet.id)),
  armors: BODY_ARMORS.filter((armor) => ['armor-l2-police', 'armor-l3-light-plate'].includes(armor.id)),
  containers: CONTAINER_GEAR.filter((gear) => ['bag-field-12', 'bag-assault-20', 'rig-basic-8', 'rig-tactical-12', 'case-alpha'].includes(gear.id)),
}

export const BASIC_KIT_PRICE = 86000
