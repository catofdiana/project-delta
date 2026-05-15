import type { InventoryItem } from '../types/item'
import type { InventoryTarget } from '../game/inventorySystem'
import { formatCoins, formatWeight, rarityClass } from '../utils/format'

type SearchProgress = {
  name: string
  remaining: number
  total: number
}

type LootPanelProps = {
  currentContainerName?: string
  containerLocked?: boolean
  searched?: boolean
  searchProgress?: SearchProgress
  loot: InventoryItem[]
  disabledReason?: string
  feedback?: string
  onStartSearch: () => void
  onContinueSearch: () => void
  onPickup: (item: InventoryItem, target?: InventoryTarget) => void
  onEquipLootWeapon?: (item: InventoryItem) => void
  prioritizeResults?: boolean
  resultState?: 'none' | 'unsearched' | 'searching' | 'empty' | 'ready'
}

const rarityGroups = ['红色', '金色', '紫色', '蓝色', '绿色', '灰色'] as const

export function LootPanel({
  currentContainerName,
  containerLocked,
  loot,
  disabledReason,
  feedback,
  onPickup,
  onEquipLootWeapon,
  prioritizeResults = false,
  resultState = 'none',
}: LootPanelProps) {
  const highValueLoot = loot.filter((item) => item.rarity === '金色' || item.rarity === '红色')
  const title =
    resultState === 'ready'
      ? '搜索结果'
      : resultState === 'empty'
        ? '搜索结果'
        : resultState === 'searching'
          ? '搜索进度'
          : '搜索与拾取'

  return (
    <section
      className={`panel loot-panel ${currentContainerName && resultState === 'unsearched' ? 'loot-panel-ready' : ''} ${loot.length ? 'loot-panel-has-results' : ''} ${prioritizeResults ? 'loot-panel-priority' : ''}`}
    >
      <div className="loot-panel-heading">
        <div>
          <div className="panel-title">{title}</div>
          {resultState === 'ready' ? <strong>{loot.length} 件可拾取物资</strong> : null}
          {resultState === 'empty' ? <strong>该容器没有可拾取物资</strong> : null}
          {resultState === 'searching' ? <strong>搜索尚未完成</strong> : null}
        </div>
      </div>

      {currentContainerName ? (
        <div className="container-line compact-container-line">
          <div>
            <strong>{currentContainerName}</strong>
            <p>
              {resultState === 'ready'
                ? '已完成搜索，优先处理下方物资。'
                : resultState === 'empty'
                  ? '已完成搜索，但该容器为空。'
                  : resultState === 'searching'
                    ? '正在搜索，完成后会在这里显示结果。'
                    : containerLocked
                      ? '该容器可能需要钥匙或密码。'
                      : '先在下方地点卡片里开始搜索。'}
            </p>
          </div>
        </div>
      ) : (
        <p className="muted">当前位置没有可搜索容器。</p>
      )}

      {disabledReason ? <div className="inline-alert">{disabledReason}</div> : null}
      {feedback && resultState !== 'ready' && resultState !== 'empty' ? <div className="inline-feedback">{feedback}</div> : null}
      {highValueLoot.length ? (
        <div className="high-value-alert">
          <strong>高价值物资</strong>
          <span>{highValueLoot.map((item) => `${item.rarity} ${item.name}`).join('、')}</span>
        </div>
      ) : null}

      <div className="loot-results">
        {loot.length ? (
          rarityGroups.map((rarity) => {
            const items = loot.filter((item) => item.rarity === rarity)
            if (!items.length) return null
            return (
              <div className="loot-rarity-group" key={rarity}>
                <div className="loot-rarity-title">{rarity}物资</div>
                {items.map((item) => (
                  <article key={item.instanceId} className={`loot-row ${rarityClass(item.rarity)}`}>
                    <div>
                      <strong>{item.name}</strong>
                      <p>
                        {item.category} · {item.rarity} · {item.size.w}x{item.size.h} · {formatWeight(item.weight)} · {formatCoins(item.baseValue)}
                      </p>
                    </div>
                    <div className="loot-actions">
                      {item.category === '武器' ? (
                        <button
                          className="primary-btn"
                          type="button"
                          onClick={() => onEquipLootWeapon?.(item)}
                          disabled={Boolean(disabledReason)}
                          title={disabledReason}
                        >
                          装备
                        </button>
                      ) : null}
                      <button type="button" onClick={() => onPickup(item)} disabled={Boolean(disabledReason)} title={disabledReason}>
                        自动
                      </button>
                      <button type="button" onClick={() => onPickup(item, 'backpack')} disabled={Boolean(disabledReason)} title={disabledReason}>
                        背包
                      </button>
                      <button type="button" onClick={() => onPickup(item, 'secureCase')} disabled={Boolean(disabledReason)} title={disabledReason}>
                        安全箱
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )
          })
        ) : resultState === 'empty' ? (
          <div className="loot-empty-state">
            <strong>搜索完成</strong>
            <p>这个容器没有产出物资，可以继续移动或转向撤离。</p>
          </div>
        ) : resultState === 'searching' ? (
          <p className="muted">继续搜索后会在这里直接显示结果。</p>
        ) : (
          <p className="muted">搜索完成后会在这里显示物资。</p>
        )}
      </div>
    </section>
  )
}
