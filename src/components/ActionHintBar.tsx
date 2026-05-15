import type { CombatState } from '../types/combat'
import type { ExtractionPoint, MapCell } from '../types/map'

type SearchProgress = {
  name: string
  remaining: number
  total: number
}

type ActionHintBarProps = {
  cell?: MapCell
  combat?: CombatState
  searchProgress?: SearchProgress
  extraction?: ExtractionPoint
  nearbyExtraction?: ExtractionPoint
  feedback?: string
}

export function ActionHintBar({ cell, combat, searchProgress, extraction, nearbyExtraction, feedback }: ActionHintBarProps) {
  const hint = combat
    ? '战斗中：移动、搜索和撤离都已锁定，先处理当前遭遇。'
    : searchProgress
      ? `正在搜索 ${searchProgress.name}，还需要 ${searchProgress.remaining} 回合。完成后物资会直接显示在搜索区。`
      : extraction
        ? `当前位置是撤离点：${extraction.name}。确认条件后可以从中部撤离面板直接撤离。`
        : nearbyExtraction
          ? `附近发现撤离点：${nearbyExtraction.name}。靠近并站上撤离点后可以检查条件。`
          : cell?.lootContainer && !cell.lootContainer.searched
            ? `当前位置发现 ${cell.lootContainer.name}，建议先搜索，再决定继续深入或撤离。`
            : '选择方向移动，优先寻找搜索点、钥匙房和撤离点。'

  return (
    <section className={`action-hint-bar ${feedback ? 'has-feedback' : ''}`}>
      <span>{feedback ?? hint}</span>
    </section>
  )
}
