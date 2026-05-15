import type { PlayerProfile } from '../types/player'
import { calculateGearValue, calculateStashValue } from '../game/economySystem'
import { getWeaponFromLoot } from '../game/gearSystem'
import { formatCoins, rarityClass } from '../utils/format'
import { RAID_MAPS } from '../data/maps'
import type { InventoryItem } from '../types/item'

type BaseScreenProps = {
  profile: PlayerProfile
  message?: string
  onOpenLoadout: () => void
  onOpenMapSelect: () => void
  onSellAll: () => void
  onEquipStashWeapon: (item: InventoryItem) => void
  onBuyBasicKit: () => void
  onReset: () => void
}

export function BaseScreen({ profile, message, onOpenLoadout, onOpenMapSelect, onSellAll, onEquipStashWeapon, onBuyBasicKit, onReset }: BaseScreenProps) {
  const loadout = profile.loadout
  const gearValue = calculateGearValue(loadout)
  const openMaps = RAID_MAPS.filter((map) => !map.locked && gearValue >= map.recommendedGearValue)
  const hasWeapon = Boolean(loadout.primary1 || loadout.primary2 || loadout.pistol)
  const hasArmor = Boolean(loadout.helmet && loadout.bodyArmor)
  const suggestions = [
    !hasWeapon && '当前没有武器，先购买基础装备或进入配装。',
    !hasArmor && '头盔或护甲不完整，低成本入场也建议补齐防具。',
    profile.stash.length > 0 && `仓库有 ${profile.stash.length} 件物资，可出售换哈夫币。`,
    openMaps.length > 0 ? `可进入：${openMaps.map((map) => map.name).join('、')}。` : '当前战备不足，先补充装备再进机密图。',
  ].filter(Boolean)

  return (
    <main className="screen base-screen">
      <section className="base-hero">
        <div>
          <h1>三角洲行动：烽火地带文字原型</h1>
          <p>基地整备、选择地图、进入 2D 文本网格行动，搜索、交战并撤离。</p>
        </div>
        <div className="wallet-card">
          <span>哈夫币</span>
          <strong>{formatCoins(profile.hafCoins)}</strong>
          <small>仓库估值 {formatCoins(calculateStashValue(profile.stash))}</small>
        </div>
      </section>
      {message ? <div className="toast-line">{message}</div> : null}
      <section className="base-layout">
        <div className="panel">
          <div className="panel-title">当前装备</div>
          <div className="slot-grid">
            <p>主武器 1：{loadout.primary1?.name ?? '未装备'}</p>
            <p>主武器 2：{loadout.primary2?.name ?? '未装备'}</p>
            <p>手枪：{loadout.pistol?.name ?? '未装备'}</p>
            <p>头盔：{loadout.helmet?.name ?? '未装备'}</p>
            <p>护甲：{loadout.bodyArmor?.name ?? '未装备'}</p>
            <p>胸挂：{loadout.chestRig?.name ?? '未装备'}</p>
            <p>背包：{loadout.backpack?.name ?? '未装备'}</p>
            <p>安全箱：{loadout.secureCase?.name ?? '未装备'}</p>
            <p>医疗品：{loadout.meds.map((item) => item.name).join('、') || '未携带'}</p>
            <p>弹药：{loadout.ammo.map((ammo) => ammo.name).join('、') || '未携带'}</p>
            <p>食物或补给：{loadout.supplies.map((item) => item.name).join('、') || '未携带'}</p>
          </div>
          <div className="value-banner">战备价值 {formatCoins(gearValue)}</div>
          <div className="next-step-card">
            <strong>推荐下一步</strong>
            {suggestions.map((suggestion) => (
              <p key={String(suggestion)}>{suggestion}</p>
            ))}
          </div>
          <div className="button-row">
            <button className="primary-btn" type="button" onClick={onOpenMapSelect}>
              选择地图
            </button>
            <button type="button" onClick={onOpenLoadout}>
              配装
            </button>
          </div>
        </div>
        <div className="panel">
          <div className="panel-title">仓库</div>
          <div className="stash-list">
            {profile.stash.length ? (
              profile.stash.slice(0, 48).map((item) => {
                const weapon = getWeaponFromLoot(item)
                return (
                  <span key={item.instanceId} className={`loot-pill stash-pill ${rarityClass(item.rarity)}`}>
                    {item.name}
                    {weapon ? (
                      <button type="button" onClick={() => onEquipStashWeapon(item)}>
                        装备
                      </button>
                    ) : null}
                  </span>
                )
              })
            ) : (
              <span className="muted">仓库为空。</span>
            )}
          </div>
          <div className="button-row">
            <button type="button" onClick={onSellAll} disabled={!profile.stash.length}>
              出售仓库物资
            </button>
            <button type="button" onClick={onBuyBasicKit}>
              购买基础装备
            </button>
            <button className="danger-btn" type="button" onClick={onReset}>
              重置存档
            </button>
          </div>
        </div>
        <div className="panel market-panel">
          <div className="panel-title">交易行简化版</div>
          <p>本轮不接入真实交易行联网。出售按估值 72% 换成哈夫币，购买基础装备使用固定礼包。</p>
          <ul>
            <li>安全箱内物品在行动失败后保留。</li>
            <li>高难地图会检查战备价值。</li>
            <li>装备损坏和行动失败会影响下一局投入。</li>
          </ul>
        </div>
      </section>
    </main>
  )
}
