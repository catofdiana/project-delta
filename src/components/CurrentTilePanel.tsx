import type { ExtractionPoint, MapCell } from '../types/map'
import { cellLegend } from '../utils/format'

type CurrentTilePanelProps = {
  cell?: MapCell
  extraction?: ExtractionPoint
  blockedReason?: string
  searchProgress?: {
    name: string
    remaining: number
    total: number
  }
  containerLocked?: boolean
  searched?: boolean
  searchDisabledReason?: string
  onStartSearch?: () => void
  onContinueSearch?: () => void
}

const cellTypeLabel: Record<string, string> = {
  empty: '空地',
  road: '道路',
  building: '建筑',
  cover: '掩体',
  loot: '普通搜索点',
  highValueLoot: '高价值搜索点',
  weaponCache: '武器箱区域',
  medical: '医疗物资点',
  office: '办公区',
  serverRoom: '服务器室',
  safeRoom: '保险房',
  enemyPatrol: '敌人巡逻区',
  sniperZone: '狙击威胁区',
  bossArea: '首领区',
  danger: '危险区',
  extraction: '撤离点',
  lockedRoom: '钥匙房',
  unknown: '未探索区域',
}

const riskText = (dangerLevel?: number) => {
  if (!dangerLevel) return '低'
  if (dangerLevel >= 0.72) return '极高'
  if (dangerLevel >= 0.48) return '高'
  if (dangerLevel >= 0.24) return '中'
  return '低'
}

export function CurrentTilePanel({
  cell,
  extraction,
  blockedReason,
  searchProgress,
  containerLocked,
  searched,
  searchDisabledReason,
  onStartSearch,
  onContinueSearch,
}: CurrentTilePanelProps) {
  if (!cell) {
    return (
      <section className="panel current-tile-panel">
        <div className="panel-title">当前位置</div>
        <p className="muted">当前位置数据不可用。</p>
      </section>
    )
  }

  const container = cell.lootContainer
  const hasSearch = Boolean(container && !container.searched)
  const containerSearched = Boolean(container && (container.searched || searched))
  const progress = searchProgress ? Math.round(((searchProgress.total - searchProgress.remaining) / searchProgress.total) * 100) : 0

  return (
    <section className={`panel current-tile-panel ${hasSearch ? 'tile-has-search' : ''} ${extraction ? 'tile-has-extraction' : ''} ${searchProgress ? 'tile-searching' : ''}`}>
      <div className="panel-title">当前位置</div>
      <div className="tile-heading">
        <span className={`tile-glyph cell-${cell.type}`}>{cellLegend[cell.type]}</span>
        <div>
          <strong>{cell.areaName}</strong>
          <p>{cellTypeLabel[cell.type] ?? cell.type}</p>
        </div>
      </div>
      <div className="tile-facts">
        <span>风险：{riskText(cell.dangerLevel)}</span>
        <span>状态：{cell.explored ? '已探索' : '未探索'}</span>
        <span>容器：{container ? container.name : '无'}</span>
      </div>
      {container && !containerSearched ? (
        <div className="tile-callout search-callout">
          <div className="search-callout-header">
            <div>
              <strong>{searchProgress ? `正在搜索 ${searchProgress.name}` : '可搜索容器'}</strong>
              <p>
                {container.name} · {container.searchTurns} 回合
                {container.locked || containerLocked ? ' · 可能需要钥匙或密码' : ''}
              </p>
            </div>
            {container.locked || containerLocked ? <span className="danger-chip">可能上锁</span> : null}
          </div>
          {searchProgress ? (
            <div className="search-box embedded-search-box">
              <div className="search-progress-header">
                <span>
                  剩余 {searchProgress.remaining}/{searchProgress.total} 回合
                </span>
                <span>搜索期间无法移动</span>
              </div>
              <div className="search-progress-track">
                <div style={{ width: `${progress}%` }} />
              </div>
              <button className="primary-btn search-cta" type="button" onClick={onContinueSearch} disabled={Boolean(searchDisabledReason)} title={searchDisabledReason}>
                继续搜索
              </button>
            </div>
          ) : (
            <button className="primary-btn search-cta" type="button" onClick={onStartSearch} disabled={Boolean(searchDisabledReason)} title={searchDisabledReason}>
              开始搜索
            </button>
          )}
        </div>
      ) : null}
      {extraction ? (
        <div className="tile-callout extraction-callout">
          <strong>{extraction.name}</strong>
          <p>{extraction.description}</p>
        </div>
      ) : null}
      {containerSearched ? <span className="success-chip compact-search-chip">容器已搜索，结果在上方显示</span> : null}
      {searchDisabledReason && !containerSearched ? <div className="inline-alert">{searchDisabledReason}</div> : null}
      {blockedReason && !containerSearched ? <div className="inline-alert">{blockedReason}</div> : null}
    </section>
  )
}
