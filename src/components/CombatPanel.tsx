import type { CombatAction, CombatState } from '../types/combat'
import type { Loadout } from '../types/player'
import { getActiveAmmo, getActiveWeapon } from '../game/combatSystem'

type CombatPanelProps = {
  combat?: CombatState
  loadout: Loadout
  onAction: (action: CombatAction) => void
}

const actions: CombatAction[] = ['射击', '精确射击', '压制射击', '更换弹匣', '使用医疗品', '投掷道具', '寻找掩体', '撤退']

export function CombatPanel({ combat, loadout, onAction }: CombatPanelProps) {
  const weapon = getActiveWeapon(loadout)
  const ammo = getActiveAmmo(loadout, weapon)
  const incompatible = weapon && (!ammo || !weapon.compatibleAmmo.includes(ammo.id))
  const helmetBroken = Boolean(loadout.helmet && loadout.helmet.durability <= 0)
  const armorBroken = Boolean(loadout.bodyArmor && loadout.bodyArmor.durability <= 0)
  const recommendation = incompatible
    ? '弹药不兼容，优先撤退或寻找掩体。'
    : combat?.enemy.armorLevel && combat.enemy.armorLevel >= 5
      ? '敌人护甲很高，建议精确射击或撤退。'
      : combat?.distance && combat.distance > 100
        ? '距离较远，精确射击更稳。'
        : '距离可控，射击或压制射击都可用。'

  return (
    <section className={`panel combat-panel ${combat ? 'active-combat' : ''}`}>
      <div className="panel-title">战斗</div>
      {combat ? (
        <>
          <div className="enemy-card">
            <div>
              <strong>{combat.enemy.name}</strong>
              <span>{combat.enemy.type}</span>
              <p>
                生命 {combat.enemy.health}/{combat.enemy.maxHealth} · 护甲 {combat.enemy.armorLevel}级 · 距离 {combat.distance}m · 回合 {combat.round}
              </p>
            </div>
            <meter min={0} max={combat.enemy.maxHealth} value={combat.enemy.health} />
          </div>
          <div className="combat-loadout-card">
            <span>当前武器</span>
            <strong>{weapon ? weapon.name : '未装备'}</strong>
            <p>{ammo ? `${ammo.name} · 穿透 ${ammo.penetrationLevel}` : '无兼容弹药'}</p>
          </div>
          <div className="combat-advice">
            <strong>推荐动作</strong>
            <p>{recommendation}</p>
          </div>
          <div className="combat-last-result">
            <span>最近结果</span>
            <p>{combat.lastMessage}</p>
          </div>
          {incompatible ? <p className="danger-text">弹药不兼容，射击行动会失败。请撤退或寻找掩体。</p> : null}
          {helmetBroken || armorBroken ? <p className="danger-text">防具已损坏：{[helmetBroken && '头盔', armorBroken && '护甲'].filter(Boolean).join('、')} 失去防护。</p> : null}
          <div className="combat-actions">
            {actions.map((action) => (
              <button key={action} type="button" onClick={() => onAction(action)}>
                {action}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="muted">当前没有遭遇战。</p>
      )}
    </section>
  )
}
