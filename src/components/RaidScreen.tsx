import { useEffect, useState } from 'react'
import { ActionLog } from './ActionLog'
import { CombatPanel } from './CombatPanel'
import { CurrentTilePanel } from './CurrentTilePanel'
import { InventoryPanel } from './InventoryPanel'
import { LootPanel } from './LootPanel'
import { MapGrid } from './MapGrid'
import { PlayerStatus } from './PlayerStatus'
import { RaidStatusBanner } from './RaidStatusBanner'
import { ActionHintBar } from './ActionHintBar'
import type { CombatAction, CombatState } from '../types/combat'
import type { InventoryItem } from '../types/item'
import type { ExtractionPoint } from '../types/map'
import type { RaidRuntime } from '../game/gameState'
import type { InventoryTarget } from '../game/inventorySystem'

type SearchProgress = {
  name: string
  remaining: number
  total: number
}

type RaidScreenProps = {
  runtime: RaidRuntime
  combat?: CombatState
  currentExtraction?: ExtractionPoint
  currentContainerName?: string
  containerLocked?: boolean
  containerSearched?: boolean
  searchProgress?: SearchProgress
  activeLoot: InventoryItem[]
  feedback?: string
  onMove: (direction: 'up' | 'down' | 'left' | 'right') => void
  onStartSearch: () => void
  onContinueSearch: () => void
  onPickup: (item: InventoryItem, target?: InventoryTarget) => void
  onEquipLootWeapon: (item: InventoryItem) => void
  onCombatAction: (action: CombatAction) => void
  onMoveInventoryItem: (from: InventoryTarget, to: InventoryTarget, item: InventoryItem) => void
  onDropInventoryItem: (target: InventoryTarget, item: InventoryItem) => void
  onExtract: () => void
  onAbort: () => void
}

type RaidTab = 'status' | 'inventory' | 'log' | 'combat'
type LootResultState = 'none' | 'unsearched' | 'searching' | 'empty' | 'ready'

export function RaidScreen({
  runtime,
  combat,
  currentExtraction,
  currentContainerName,
  containerLocked,
  containerSearched,
  searchProgress,
  activeLoot,
  feedback,
  onMove,
  onStartSearch,
  onContinueSearch,
  onPickup,
  onEquipLootWeapon,
  onCombatAction,
  onMoveInventoryItem,
  onDropInventoryItem,
  onExtract,
  onAbort,
}: RaidScreenProps) {
  const [activeTab, setActiveTab] = useState<RaidTab>(combat ? 'combat' : 'status')
  const currentCell = runtime.generatedMap.cells[runtime.session.position.y]?.[runtime.session.position.x]
  const movementLockedReason = combat ? '战斗中无法移动' : searchProgress ? '搜索中无法移动' : undefined
  const prioritizeLootResults = Boolean(containerSearched && !searchProgress)
  const lootResultState: LootResultState = !currentContainerName
    ? 'none'
    : searchProgress
      ? 'searching'
      : containerSearched
        ? activeLoot.length
          ? 'ready'
          : 'empty'
        : 'unsearched'

  useEffect(() => {
    if (combat) setActiveTab('combat')
  }, [combat])

  return (
    <main className="screen raid-screen">
      <RaidStatusBanner session={runtime.session} cell={currentCell} combat={combat} searchProgress={searchProgress} extraction={currentExtraction} />
      {combat ? (
        <section className="encounter-strip">
          <div>
            <span>遭遇敌人</span>
            <strong>{combat.enemy.name}</strong>
            <p>
              {combat.enemy.type} · 距离 {combat.distance}m · 护甲 {combat.enemy.armorLevel}级 · 当前回合 {combat.round}
            </p>
          </div>
          <span className="threat-badge">威胁等级 {combat.enemy.armorLevel >= 5 ? '高' : combat.enemy.armorLevel >= 3 ? '中' : '低'}</span>
        </section>
      ) : null}
      <section className="raid-topbar">
        <div>
          <h1>{runtime.session.map.name}</h1>
          <p>
            坐标 {runtime.session.position.x},{runtime.session.position.y} · WASD / 方向键移动
          </p>
        </div>
        <div className="movement-pad">
          <button type="button" onClick={() => onMove('up')} disabled={Boolean(movementLockedReason)} title={movementLockedReason}>
            ↑
          </button>
          <button type="button" onClick={() => onMove('left')} disabled={Boolean(movementLockedReason)} title={movementLockedReason}>
            ←
          </button>
          <button type="button" onClick={() => onMove('down')} disabled={Boolean(movementLockedReason)} title={movementLockedReason}>
            ↓
          </button>
          <button type="button" onClick={() => onMove('right')} disabled={Boolean(movementLockedReason)} title={movementLockedReason}>
            →
          </button>
        </div>
        <div className="button-row">
          <button className="primary-btn" type="button" disabled={!currentExtraction} onClick={onExtract} title={!currentExtraction ? '当前位置不是撤离点' : undefined}>
            撤离
          </button>
          <button className="danger-btn" type="button" onClick={onAbort}>
            放弃行动
          </button>
        </div>
      </section>
      <section className="raid-layout">
        <div className="raid-map-column">
          <MapGrid generatedMap={runtime.generatedMap} playerPosition={runtime.session.position} />
        </div>
        <div className={`raid-operation-column ${prioritizeLootResults ? 'has-priority-loot' : ''}`}>
          <ActionHintBar cell={currentCell} combat={combat} searchProgress={searchProgress} extraction={currentExtraction} feedback={feedback} />
          <LootPanel
            currentContainerName={currentContainerName}
            containerLocked={containerLocked}
            searched={containerSearched}
            searchProgress={searchProgress}
            loot={activeLoot}
            disabledReason={combat ? '交战中不能搜索或拾取' : undefined}
            feedback={feedback}
            onStartSearch={onStartSearch}
            onContinueSearch={onContinueSearch}
            onPickup={onPickup}
            onEquipLootWeapon={onEquipLootWeapon}
            prioritizeResults={prioritizeLootResults}
            resultState={lootResultState}
          />
          <CurrentTilePanel
            cell={currentCell}
            extraction={currentExtraction}
            blockedReason={movementLockedReason}
            searchProgress={searchProgress}
            containerLocked={containerLocked}
            searched={containerSearched}
            searchDisabledReason={combat ? '交战中不能搜索或拾取' : undefined}
            onStartSearch={onStartSearch}
            onContinueSearch={onContinueSearch}
          />
        </div>
        <div className="raid-side-column">
          <div className="raid-tabs" role="tablist" aria-label="行动侧栏">
            <button type="button" className={activeTab === 'status' ? 'active' : ''} onClick={() => setActiveTab('status')}>
              状态
            </button>
            <button type="button" className={activeTab === 'inventory' ? 'active' : ''} onClick={() => setActiveTab('inventory')}>
              背包
            </button>
            <button type="button" className={activeTab === 'log' ? 'active' : ''} onClick={() => setActiveTab('log')}>
              日志
            </button>
            <button type="button" className={`${activeTab === 'combat' ? 'active' : ''} ${combat ? 'danger-tab' : ''}`} onClick={() => setActiveTab('combat')}>
              战斗
            </button>
          </div>
          <div className="raid-tab-content">
            {activeTab === 'status' ? <PlayerStatus session={runtime.session} loadout={runtime.loadout} extraction={currentExtraction} /> : null}
            {activeTab === 'inventory' ? (
              <InventoryPanel session={runtime.session} loadout={runtime.loadout} onMoveItem={onMoveInventoryItem} onDropItem={onDropInventoryItem} />
            ) : null}
            {activeTab === 'log' ? <ActionLog logs={runtime.session.logs} /> : null}
            {activeTab === 'combat' ? <CombatPanel combat={combat} loadout={runtime.loadout} onAction={onCombatAction} /> : null}
          </div>
        </div>
      </section>
    </main>
  )
}
