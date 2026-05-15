import type { ExtractionPoint } from '../types/map'
import type { Loadout, RaidSession } from '../types/player'
import { calculateGearValue } from '../game/economySystem'
import { formatCoins, formatWeight } from '../utils/format'

type PlayerStatusProps = {
  session: RaidSession
  loadout: Loadout
  extraction?: ExtractionPoint
}

export function PlayerStatus({ session, loadout, extraction }: PlayerStatusProps) {
  const condition = session.condition
  const statuses = [
    condition.bleeding && '流血',
    condition.fracture && '骨折',
    condition.pain && '疼痛',
    condition.fatigue && '疲劳',
    condition.dizzy && '眩晕',
  ].filter(Boolean)
  const healthTone = condition.health <= 35 ? 'critical' : condition.health <= 65 ? 'warning' : 'stable'
  const armorAlerts = [
    loadout.helmet && loadout.helmet.durability <= loadout.helmet.maxDurability * 0.25 && `头盔耐久低：${loadout.helmet.durability}/${loadout.helmet.maxDurability}`,
    loadout.bodyArmor && loadout.bodyArmor.durability <= loadout.bodyArmor.maxDurability * 0.25 && `护甲耐久低：${loadout.bodyArmor.durability}/${loadout.bodyArmor.maxDurability}`,
  ].filter(Boolean)

  return (
    <section className="panel status-panel">
      <div className="panel-title">状态</div>
      <div className={`vital-strip vital-${healthTone}`}>
        <span>生命状态</span>
        <strong>{condition.health}/100</strong>
      </div>
      <div className="status-grid">
        <span>生命值</span>
        <strong>{condition.health}/100</strong>
        <span>体力</span>
        <strong>{condition.stamina}/100</strong>
        <span>回合</span>
        <strong>
          {session.turn}/{session.map.timeLimit}
        </strong>
        <span>负重</span>
        <strong>{formatWeight(session.carriedWeight)}</strong>
        <span>战备价值</span>
        <strong>{formatCoins(calculateGearValue(loadout))}</strong>
      </div>
      <div className="condition-row">
        {statuses.length ? statuses.map((status) => <span key={String(status)} className="danger-chip">{status}</span>) : <span className="success-chip">状态稳定</span>}
      </div>
      {armorAlerts.length ? <div className="inline-alert">{armorAlerts.join('；')}</div> : null}
      <div className="gear-lines">
        <p>主武器：{loadout.primary1?.name ?? '未装备'}</p>
        <p>弹药：{loadout.ammo.map((ammo) => ammo.name).join('、') || '未携带'}</p>
        <p>头盔：{loadout.helmet ? `${loadout.helmet.name} (${loadout.helmet.durability}/${loadout.helmet.maxDurability})` : '无'}</p>
        <p>护甲：{loadout.bodyArmor ? `${loadout.bodyArmor.name} (${loadout.bodyArmor.durability}/${loadout.bodyArmor.maxDurability})` : '无'}</p>
      </div>
      {extraction ? (
        <div className="extraction-card">
          <strong>{extraction.name}</strong>
          <span>{extraction.type}</span>
          <p>{extraction.description}</p>
        </div>
      ) : null}
    </section>
  )
}
