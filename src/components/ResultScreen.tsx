import type { RaidResult } from '../types/player'
import { formatCoins, rarityClass } from '../utils/format'

type ResultScreenProps = {
  result: RaidResult
  onBackToBase: () => void
}

export function ResultScreen({ result, onBackToBase }: ResultScreenProps) {
  const items = result.status === 'success' ? result.loot : result.secureLoot
  const nextAdvice =
    result.status === 'success'
      ? '出售低价值物资，补充弹药和医疗品后可以挑战更高收益路线。'
      : result.secureLoot.length
        ? '安全箱物资已保留，先出售或整理仓库，再补充基础装备。'
        : '本局没有保留物资，建议购买基础装备包，从零号大坝低风险路线恢复资金。'

  return (
    <main className="screen result-screen">
      <section className="panel result-card">
        <div className="result-title">
          <h1>{result.title}</h1>
          <span>{result.mapName}</span>
        </div>
        <div className="result-stats">
          <div>
            <span>行动回合</span>
            <strong>{result.turns}</strong>
          </div>
          <div>
            <span>带出价值</span>
            <strong>{formatCoins(result.gainedValue)}</strong>
          </div>
          <div>
            <span>损失价值</span>
            <strong>{formatCoins(result.lostValue)}</strong>
          </div>
        </div>
        <div className="result-summary-card">
          <strong>{result.status === 'success' ? '带出物资' : '安全箱保留'}</strong>
          <p>{result.status === 'success' ? '背包、胸挂、口袋和安全箱物资已进入仓库。' : '行动失败时只保留安全箱内物品，其余携带装备和战利品丢失。'}</p>
          <span>{nextAdvice}</span>
        </div>
        <div className="item-list result-loot">
          {items.length ? (
            items.map((item) => (
              <span className={`loot-pill ${rarityClass(item.rarity)}`} key={item.instanceId}>
                {item.name}
              </span>
            ))
          ) : (
            <span className="muted">{result.status === 'success' ? '没有带出物资。' : '安全箱内没有保留物资。'}</span>
          )}
        </div>
        <div className="result-log">
          {result.logs.slice(-18).map((log, index) => (
            <p key={`${log}-${index}`}>{log}</p>
          ))}
        </div>
        <button className="primary-btn" type="button" onClick={onBackToBase}>
          返回基地
        </button>
      </section>
    </main>
  )
}
