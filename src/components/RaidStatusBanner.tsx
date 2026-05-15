import type { CombatState } from '../types/combat'
import type { ExtractionPoint, MapCell } from '../types/map'
import type { RaidSession } from '../types/player'

type SearchProgress = {
  name: string
  remaining: number
  total: number
}

type RaidStatusBannerProps = {
  session: RaidSession
  cell?: MapCell
  combat?: CombatState
  searchProgress?: SearchProgress
  extraction?: ExtractionPoint
}

const riskLabel = (risk?: number) => {
  if (!risk) return '低风险'
  if (risk >= 0.72) return '极高风险'
  if (risk >= 0.48) return '高风险'
  if (risk >= 0.24) return '中风险'
  return '低风险'
}

export function RaidStatusBanner({ session, cell, combat, searchProgress, extraction }: RaidStatusBannerProps) {
  const lowHealth = session.condition.health <= 35
  const urgentStatus = lowHealth || session.condition.bleeding || session.condition.fracture
  const isHighRisk = (cell?.dangerLevel ?? 0) >= 0.48 || ['bossArea', 'sniperZone', 'enemyPatrol', 'danger'].includes(cell?.type ?? '')

  const status = combat
    ? {
        label: '遭遇战',
        title: `遭遇 ${combat.enemy.name}`,
        detail: `${combat.enemy.type} · 距离 ${combat.distance}m · 威胁 ${combat.enemy.armorLevel}级护甲`,
        tone: 'danger',
      }
    : searchProgress
      ? {
          label: '搜索中',
          title: `正在搜索 ${searchProgress.name}`,
          detail: `剩余 ${searchProgress.remaining}/${searchProgress.total} 回合，完成后显示物资`,
          tone: 'search',
        }
      : extraction
        ? {
            label: '撤离点',
            title: extraction.name,
            detail: `${extraction.type} · ${extraction.description}`,
            tone: 'extract',
          }
        : urgentStatus || isHighRisk
          ? {
              label: '行动危险',
              title: urgentStatus ? '身体状态不稳' : cell?.areaName ?? '高风险区域',
              detail: urgentStatus ? '优先止血、治疗或脱离交战区域' : `${riskLabel(cell?.dangerLevel)}，可能触发遭遇战`,
              tone: 'warning',
            }
          : {
              label: '探索中',
              title: cell?.areaName ?? '未知区域',
              detail: cell?.lootContainer ? `发现 ${cell.lootContainer.name}，可以开始搜索` : '移动、观察周围点位并寻找撤离路线',
              tone: 'neutral',
            }

  return (
    <section className={`raid-status-banner banner-${status.tone}`}>
      <div>
        <span className="status-kicker">{status.label}</span>
        <strong>{status.title}</strong>
        <p>{status.detail}</p>
      </div>
      <div className="status-metrics">
        <span>回合 {session.turn}/{session.map.timeLimit}</span>
        <span>生命 {session.condition.health}</span>
      </div>
    </section>
  )
}
