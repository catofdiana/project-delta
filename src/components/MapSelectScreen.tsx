import { RAID_MAPS } from '../data/maps'
import { calculateGearValue } from '../game/economySystem'
import type { PlayerProfile } from '../types/player'
import { formatCoins } from '../utils/format'

type MapSelectScreenProps = {
  profile: PlayerProfile
  onSelectMap: (mapId: string) => void
  onBack: () => void
}

export function MapSelectScreen({ profile, onSelectMap, onBack }: MapSelectScreenProps) {
  const gearValue = calculateGearValue(profile.loadout)
  return (
    <main className="screen map-select-screen">
      <section className="screen-header">
        <div>
          <h1>地图选择</h1>
          <p>普通图适合低成本入场，机密和绝密图会检查战备价值。</p>
        </div>
        <div className="header-actions">
          <strong>当前战备 {formatCoins(gearValue)}</strong>
          <button type="button" onClick={onBack}>
            返回基地
          </button>
        </div>
      </section>
      <section className="map-card-grid">
        {RAID_MAPS.map((map) => {
          const lockedByGear = gearValue < map.recommendedGearValue
          const gap = Math.max(0, map.recommendedGearValue - gearValue)
          const riskHint = map.difficulty === '绝密' ? '高收益高风险，建议完整护甲、高穿弹和安全箱。' : map.difficulty === '机密' ? '推荐携带中级护甲、足量医疗品和兼容弹药。' : '适合低成本熟悉搜索和撤离路线。'
          return (
            <article className={`panel map-card ${map.locked ? 'disabled-card' : ''}`} key={map.id}>
              <div className="map-card-top">
                <h2>{map.name}</h2>
                <span>{map.difficulty}</span>
              </div>
              <p>{map.description}</p>
              <div className="map-meta">
                <span>
                  尺寸 {map.size.w}x{map.size.h}
                </span>
                <span>时限 {map.timeLimit}</span>
                <span>撤离点 {map.extractionCount}</span>
                <span>准入 {formatCoins(map.recommendedGearValue)}</span>
              </div>
              <div className={`access-card ${lockedByGear ? 'access-locked' : 'access-ready'}`}>
                <strong>{lockedByGear ? '准入不足' : '可以进入'}</strong>
                <p>{lockedByGear ? `还差 ${formatCoins(gap)} 战备价值。` : riskHint}</p>
              </div>
              <div className="area-list">
                <strong>高价值点</strong>
                <span>{map.highValueAreas.join('、')}</span>
              </div>
              <button className="primary-btn" type="button" disabled={map.locked || lockedByGear} onClick={() => onSelectMap(map.id)}>
                {map.locked ? '后续扩展' : lockedByGear ? '战备不足' : '进入行动'}
              </button>
            </article>
          )
        })}
      </section>
    </main>
  )
}
