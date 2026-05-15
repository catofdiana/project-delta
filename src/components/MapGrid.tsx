import type { GeneratedRaidMap, Position } from '../types/map'
import { cellLegend } from '../utils/format'

type MapGridProps = {
  generatedMap: GeneratedRaidMap
  playerPosition: Position
}

export function MapGrid({ generatedMap, playerPosition }: MapGridProps) {
  return (
    <section className="panel map-panel">
      <div className="panel-title">2D 文本网格地图</div>
      <div className="map-grid" style={{ gridTemplateColumns: `repeat(${generatedMap.template.size.w}, minmax(24px, 1fr))` }}>
        {generatedMap.cells.flatMap((row, y) =>
          row.map((cell, x) => {
            const isPlayer = playerPosition.x === x && playerPosition.y === y
            const label = isPlayer ? '我' : cell.explored ? cellLegend[cell.type] : cellLegend.unknown
            const hasSearch = Boolean(cell.explored && cell.lootContainer && !cell.lootContainer.searched)
            const hasExtraction = Boolean(cell.explored && cell.extractionId)
            const hasThreat = cell.explored && ['enemyPatrol', 'sniperZone', 'bossArea', 'danger'].includes(cell.type)
            return (
              <button
                key={cell.id}
                className={`map-cell cell-${cell.explored ? cell.type : 'unknown'} ${isPlayer ? 'player-cell' : ''} ${hasSearch ? 'cell-searchable' : ''} ${hasExtraction ? 'cell-extractable' : ''} ${hasThreat ? 'cell-threat' : ''}`}
                title={cell.explored ? `${cell.areaName}｜${cell.lootContainer ? `${cell.lootContainer.name}｜` : ''}${cell.note ?? cell.type}` : '未探索区域'}
                type="button"
              >
                {label}
              </button>
            )
          }),
        )}
      </div>
      <div className="legend-row">
        <span><b>我</b> 当前位置</span>
        <span><b>搜/金/保/服</b> 搜索点</span>
        <span><b>巡/狙/首</b> 敌情</span>
        <span><b>撤</b> 撤离点</span>
      </div>
    </section>
  )
}
