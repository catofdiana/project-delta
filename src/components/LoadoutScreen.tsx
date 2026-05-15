import type { ReactNode } from 'react'
import { AMMO_ITEMS } from '../data/ammo'
import { BODY_ARMORS, HELMETS } from '../data/armor'
import { CONTAINER_GEAR } from '../data/containers'
import { LOOT_ITEMS } from '../data/lootItems'
import { WEAPONS } from '../data/weapons'
import { calculateGearValue } from '../game/economySystem'
import { createInventoryItem } from '../game/inventorySystem'
import type { Armor, ContainerGear } from '../types/armor'
import type { InventoryItem } from '../types/item'
import type { Loadout, PlayerProfile } from '../types/player'
import type { Ammo, Weapon } from '../types/weapon'
import { formatCoins } from '../utils/format'

type LoadoutScreenProps = {
  profile: PlayerProfile
  onSetLoadout: (loadout: Loadout) => void
  onBuyLoadoutChange: (loadout: Loadout, cost: number, message: string) => void
  onBack: () => void
}

const starterMeds = LOOT_ITEMS.filter((item) => ['med-bandage', 'med-simple-kit', 'med-painkiller', 'med-surgery-kit', 'med-adrenaline'].includes(item.id))
const starterSupplies = LOOT_ITEMS.filter((item) => ['junk-energy-bar', 'junk-water-bottle', 'junk-canned-food'].includes(item.id))

export function LoadoutScreen({ profile, onSetLoadout, onBuyLoadoutChange, onBack }: LoadoutScreenProps) {
  const setWeapon = (slot: 'primary1' | 'primary2' | 'pistol', weapon: Weapon) => {
    onBuyLoadoutChange({ ...profile.loadout, [slot]: weapon }, weapon.baseValue, `已购买并装备 ${weapon.name}。`)
  }

  const setArmor = (slot: 'helmet' | 'bodyArmor', armor: Armor) => {
    onBuyLoadoutChange({ ...profile.loadout, [slot]: { ...armor } }, armor.baseValue, `已购买并装备 ${armor.name}。`)
  }

  const setContainer = (slot: 'backpack' | 'chestRig' | 'secureCase', gear: ContainerGear) => {
    onBuyLoadoutChange({ ...profile.loadout, [slot]: gear }, gear.baseValue, `已购买并装备 ${gear.name}。`)
  }

  const setAmmo = (ammo: Ammo) => {
    onBuyLoadoutChange({ ...profile.loadout, ammo: [ammo] }, ammo.baseValue * 30, `已购买 30 发 ${ammo.name}。`)
  }

  const addMed = (item: InventoryItem) => {
    onBuyLoadoutChange({ ...profile.loadout, meds: [...profile.loadout.meds, item] }, item.baseValue, `已购买 ${item.name}。`)
  }

  const addSupply = (item: InventoryItem) => {
    onBuyLoadoutChange({ ...profile.loadout, supplies: [...profile.loadout.supplies, item] }, item.baseValue, `已购买 ${item.name}。`)
  }

  return (
    <main className="screen loadout-screen">
      <section className="screen-header">
        <div>
          <h1>配装</h1>
          <p>选择武器、防具、容器、弹药和医疗品。弹药必须和当前武器口径兼容。</p>
        </div>
        <div className="header-actions">
          <strong>战备价值 {formatCoins(calculateGearValue(profile.loadout))}</strong>
          <button type="button" onClick={onBack}>
            返回基地
          </button>
        </div>
      </section>
      <section className="loadout-layout">
        <div className="panel">
          <div className="panel-title">装备槽位</div>
          <div className="slot-grid">
            <p>主武器 1：{profile.loadout.primary1?.name ?? '未装备'}</p>
            <p>主武器 2：{profile.loadout.primary2?.name ?? '未装备'}</p>
            <p>手枪：{profile.loadout.pistol?.name ?? '未装备'}</p>
            <p>头盔：{profile.loadout.helmet?.name ?? '未装备'}</p>
            <p>护甲：{profile.loadout.bodyArmor?.name ?? '未装备'}</p>
            <p>胸挂：{profile.loadout.chestRig?.name ?? '未装备'}</p>
            <p>背包：{profile.loadout.backpack?.name ?? '未装备'}</p>
            <p>安全箱：{profile.loadout.secureCase?.name ?? '未装备'}</p>
            <p>医疗品：{profile.loadout.meds.map((item) => item.name).join('、') || '无'}</p>
            <p>弹药：{profile.loadout.ammo.map((ammo) => ammo.name).join('、') || '无'}</p>
            <p>食物或补给：{profile.loadout.supplies.map((item) => item.name).join('、') || '无'}</p>
          </div>
          <div className="button-row">
            <button type="button" onClick={() => onSetLoadout({ ...profile.loadout, primary1: undefined, primary2: undefined, pistol: undefined })}>
              卸下武器
            </button>
            <button type="button" onClick={() => onSetLoadout({ ...profile.loadout, meds: [], supplies: [] })}>
              清空补给
            </button>
          </div>
        </div>
        <ShopPanel title="武器">
          {WEAPONS.map((weapon) => (
            <button key={weapon.id} type="button" onClick={() => setWeapon(weapon.category === '手枪' ? 'pistol' : 'primary1', weapon)}>
              {weapon.name} · {weapon.caliber} · {formatCoins(weapon.baseValue)}
            </button>
          ))}
        </ShopPanel>
        <ShopPanel title="弹药">
          {AMMO_ITEMS.map((ammo) => (
            <button key={ammo.id} type="button" onClick={() => setAmmo(ammo)}>
              {ammo.name} · 穿透 {ammo.penetrationLevel} · {formatCoins(ammo.baseValue * 30)}
            </button>
          ))}
        </ShopPanel>
        <ShopPanel title="头盔">
          {HELMETS.map((armor) => (
            <button key={armor.id} type="button" onClick={() => setArmor('helmet', armor)}>
              {armor.name} · {armor.armorLevel}级 · {formatCoins(armor.baseValue)}
            </button>
          ))}
        </ShopPanel>
        <ShopPanel title="护甲">
          {BODY_ARMORS.map((armor) => (
            <button key={armor.id} type="button" onClick={() => setArmor('bodyArmor', armor)}>
              {armor.name} · {armor.armorLevel}级 · {formatCoins(armor.baseValue)}
            </button>
          ))}
        </ShopPanel>
        <ShopPanel title="容器装备">
          {CONTAINER_GEAR.map((gear) => (
            <button key={gear.id} type="button" onClick={() => setContainer(gear.slot === '背包' ? 'backpack' : gear.slot === '胸挂' ? 'chestRig' : 'secureCase', gear)}>
              {gear.name} · {gear.gridSize.w * gear.gridSize.h}格 · {formatCoins(gear.baseValue)}
            </button>
          ))}
        </ShopPanel>
        <ShopPanel title="医疗与补给">
          {starterMeds.map((item) => (
            <button key={item.id} type="button" onClick={() => addMed(createInventoryItem(item))}>
              {item.name} · {formatCoins(item.baseValue)}
            </button>
          ))}
          {starterSupplies.map((item) => (
            <button key={item.id} type="button" onClick={() => addSupply(createInventoryItem(item))}>
              {item.name} · {formatCoins(item.baseValue)}
            </button>
          ))}
        </ShopPanel>
      </section>
    </main>
  )
}

function ShopPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel shop-panel">
      <div className="panel-title">{title}</div>
      <div className="shop-list">{children}</div>
    </section>
  )
}
