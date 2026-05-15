import type { Loadout, RaidSession } from '../types/player'
import { containerLabel, getCapacityForTarget, inventoryValue, totalWeight, usedSlots, type InventoryTarget } from '../game/inventorySystem'
import type { InventoryItem } from '../types/item'
import { formatCoins, formatWeight, rarityClass } from '../utils/format'

type InventoryPanelProps = {
  session: RaidSession
  loadout: Loadout
  onMoveItem?: (from: InventoryTarget, to: InventoryTarget, item: InventoryItem) => void
  onDropItem?: (target: InventoryTarget, item: InventoryItem) => void
}

const targets: InventoryTarget[] = ['backpack', 'chestRig', 'pockets', 'secureCase']

export function InventoryPanel({ session, loadout, onMoveItem, onDropItem }: InventoryPanelProps) {
  const groups = [
    ['backpack', session.inventory.backpack],
    ['chestRig', session.inventory.chestRig],
    ['pockets', session.inventory.pockets],
    ['secureCase', session.inventory.secureCase],
  ] as const

  return (
    <section className="panel inventory-panel">
      <div className="panel-title">背包与容器</div>
      <div className="inventory-groups">
        {groups.map(([target, items]) => {
          const capacity = getCapacityForTarget(target, loadout)
          return (
            <div className="inventory-group" key={target}>
              <div className="inventory-heading">
                <strong>{containerLabel(target)}</strong>
                <span>
                  {usedSlots(items)}/{capacity.slots || 0} 格 · {formatWeight(totalWeight(items))}
                </span>
              </div>
              <div className="item-list compact inventory-item-list">
                {items.length === 0 ? (
                  <span className="muted">空</span>
                ) : (
                  items.map((item) => (
                    <article key={item.instanceId} className={`inventory-item-card ${rarityClass(item.rarity)}`} title={item.description}>
                      <div>
                        <strong>{item.name}</strong>
                        <span>
                          {item.size.w}x{item.size.h} · {formatWeight(item.weight)} · {formatCoins(item.baseValue)}
                        </span>
                      </div>
                      {(onMoveItem || onDropItem) && (
                        <div className="inventory-actions">
                          {targets.map((nextTarget) => (
                            <button key={nextTarget} type="button" disabled={nextTarget === target} onClick={() => onMoveItem?.(target, nextTarget, item)}>
                              到{containerLabel(nextTarget)}
                            </button>
                          ))}
                          <button className="danger-btn" type="button" onClick={() => onDropItem?.(target, item)}>
                            丢弃
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>
              <p className="value-line">价值 {formatCoins(inventoryValue(items))}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
