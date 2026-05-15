import { useEffect, useMemo, useState } from 'react'
import { BaseScreen } from './components/BaseScreen'
import { LoadoutScreen } from './components/LoadoutScreen'
import { MapSelectScreen } from './components/MapSelectScreen'
import { RaidScreen } from './components/RaidScreen'
import { ResultScreen } from './components/ResultScreen'
import { getMapById } from './data/maps'
import { resolveCombatAction, maybeCreateEncounter } from './game/combatSystem'
import { purchaseBasicKit, sellAllStash, calculateGearValue } from './game/economySystem'
import { applyDropBackpackRule, applyExtractionCost, checkExtraction, getExtractionAt } from './game/extractionSystem'
import { applyRaidResult, createRaidResult, getCellAt, isOutOfTime, moveInMap, startRaid, type RaidRuntime } from './game/gameState'
import { createWeaponLoot, equipWeaponInLoadout, getWeaponFromLoot } from './game/gearSystem'
import {
  addItemToTarget,
  allRaidItems,
  autoAddItem,
  containerLabel,
  dropItemFromInventory,
  moveItemToTarget,
  type InventoryTarget,
} from './game/inventorySystem'
import { loadProfile, resetProfile, saveProfile } from './game/storage'
import type { CombatAction, CombatState } from './types/combat'
import type { InventoryItem } from './types/item'
import type { ExtractionPoint, MapCell } from './types/map'
import type { Loadout, PlayerProfile, RaidResult } from './types/player'
import { formatCoins } from './utils/format'

type Screen = 'base' | 'loadout' | 'mapSelect' | 'raid' | 'result'

type SearchProgress = {
  name: string
  remaining: number
  total: number
}

function appendLogs(runtime: RaidRuntime, logs: string[]): RaidRuntime {
  return {
    ...runtime,
    session: {
      ...runtime.session,
      logs: [...runtime.session.logs, ...logs].slice(-140),
    },
  }
}

function updateCurrentCell(runtime: RaidRuntime, updater: (cell: MapCell) => MapCell): RaidRuntime {
  const { x, y } = runtime.session.position
  const cells = runtime.generatedMap.cells.map((row, rowIndex) => (rowIndex === y ? row.map((cell, colIndex) => (colIndex === x ? updater(cell) : cell)) : row))
  return {
    ...runtime,
    generatedMap: {
      ...runtime.generatedMap,
      cells,
    },
  }
}

function inventoryWeight(items: InventoryItem[]) {
  return items.reduce((sum, item) => sum + item.weight, 0)
}

function updateRaidInventory(runtime: RaidRuntime, inventory: RaidRuntime['session']['inventory']): RaidRuntime {
  return {
    ...runtime,
    session: {
      ...runtime.session,
      inventory,
      carriedWeight: inventoryWeight(allRaidItems(inventory)),
    },
  }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('base')
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile())
  const [runtime, setRuntime] = useState<RaidRuntime | undefined>()
  const [combat, setCombat] = useState<CombatState | undefined>()
  const [result, setResult] = useState<RaidResult | undefined>()
  const [message, setMessage] = useState('')
  const [raidFeedback, setRaidFeedback] = useState('')
  const [searchProgress, setSearchProgress] = useState<SearchProgress | undefined>()
  const [activeLoot, setActiveLoot] = useState<InventoryItem[]>([])

  useEffect(() => {
    saveProfile(profile)
  }, [profile])

  const currentCell = useMemo(() => (runtime ? getCellAt(runtime.generatedMap, runtime.session.position) : undefined), [runtime])
  const currentExtraction: ExtractionPoint | undefined = useMemo(
    () => (runtime ? getExtractionAt(runtime.generatedMap.extractions, runtime.session.position) : undefined),
    [runtime],
  )

  const currentContainer = currentCell?.lootContainer

  const failRaid = (raidRuntime: RaidRuntime, logs: string[]) => {
    const finalRuntime = appendLogs(raidRuntime, logs)
    const raidResult = createRaidResult(finalRuntime, 'failed', finalRuntime.session.logs)
    setProfile((current) => applyRaidResult(current, finalRuntime, raidResult))
    setResult(raidResult)
    setRuntime(undefined)
    setCombat(undefined)
    setSearchProgress(undefined)
    setActiveLoot([])
    setRaidFeedback('')
    setScreen('result')
  }

  const succeedRaid = (raidRuntime: RaidRuntime, extraction: ExtractionPoint, logs: string[]) => {
    const inventory = applyDropBackpackRule(raidRuntime.session.inventory, extraction)
    const finalRuntime = appendLogs(
      {
        ...raidRuntime,
        session: {
          ...raidRuntime.session,
          inventory,
          status: 'success',
        },
      },
      logs,
    )
    const raidResult = createRaidResult(finalRuntime, 'success', finalRuntime.session.logs)
    setProfile((current) => applyRaidResult({ ...current, hafCoins: applyExtractionCost(current.hafCoins, extraction) }, finalRuntime, raidResult))
    setResult(raidResult)
    setRuntime(undefined)
    setCombat(undefined)
    setSearchProgress(undefined)
    setActiveLoot([])
    setRaidFeedback('')
    setScreen('result')
  }

  const setLoadout = (loadout: Loadout) => {
    setProfile((current) => ({ ...current, loadout, updatedAt: Date.now() }))
    setMessage('配装已更新。')
  }

  const buyLoadoutChange = (loadout: Loadout, cost: number, successMessage: string) => {
    setProfile((current) => {
      if (current.hafCoins < cost) {
        setMessage(`哈夫币不足，需要 ${formatCoins(cost)}。`)
        return current
      }
      setMessage(successMessage)
      return {
        ...current,
        hafCoins: current.hafCoins - cost,
        loadout,
        updatedAt: Date.now(),
      }
    })
  }

  const handleStartRaid = (mapId: string) => {
    const map = getMapById(mapId)
    if (!map) {
      setMessage('地图不存在。')
      return
    }
    if (map.locked) {
      setMessage(`${map.name} 已建立数据结构，本轮暂不开放。`)
      return
    }
    const gearValue = calculateGearValue(profile.loadout)
    if (gearValue < map.recommendedGearValue) {
      setMessage(`${map.name} 需要战备价值 ${formatCoins(map.recommendedGearValue)}，当前为 ${formatCoins(gearValue)}。`)
      return
    }
    try {
      setRuntime(startRaid(profile, mapId))
      setCombat(undefined)
      setSearchProgress(undefined)
      setActiveLoot([])
      setRaidFeedback('')
      setScreen('raid')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '无法开始行动。')
    }
  }

  const finishMoveSideEffects = (nextRuntime: RaidRuntime) => {
    if (isOutOfTime(nextRuntime)) {
      failRaid(nextRuntime, ['行动时间耗尽，未能撤离。'])
      return
    }
    const cell = getCellAt(nextRuntime.generatedMap, nextRuntime.session.position)
    const encounter = cell ? maybeCreateEncounter(cell, nextRuntime.session.map) : undefined
    if (encounter) {
      setCombat(encounter)
      setRaidFeedback(`遭遇 ${encounter.enemy.name}，移动和搜索已锁定。`)
      setRuntime(appendLogs(nextRuntime, [`${encounter.lastMessage} 遭遇 ${encounter.enemy.name}。`]))
      return
    }
    setRuntime(nextRuntime)
  }

  const handleMove = (direction: 'up' | 'down' | 'left' | 'right') => {
    if (!runtime) return
    if (combat) {
      setRaidFeedback('正在战斗中，无法移动。')
      setRuntime(appendLogs(runtime, ['正在战斗中，无法移动。']))
      return
    }
    if (searchProgress) {
      setRaidFeedback('搜索尚未结束，无法移动。')
      setRuntime(appendLogs(runtime, ['搜索尚未结束，无法移动。']))
      return
    }
    const move = moveInMap(runtime, direction)
    if (!move.moved) {
      setRaidFeedback(move.logs[0] ?? '无法移动。')
      setRuntime(appendLogs(runtime, move.logs))
      return
    }
    setActiveLoot([])
    setRaidFeedback(move.logs[0] ?? '')
    finishMoveSideEffects(move.runtime)
  }

  useEffect(() => {
    if (screen !== 'raid') return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (key === 'w' || event.key === 'ArrowUp') handleMove('up')
      if (key === 'a' || event.key === 'ArrowLeft') handleMove('left')
      if (key === 's' || event.key === 'ArrowDown') handleMove('down')
      if (key === 'd' || event.key === 'ArrowRight') handleMove('right')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [screen, runtime, combat, searchProgress])

  const handleStartSearch = () => {
    if (!runtime) return
    if (combat) {
      setRaidFeedback('交战中不能搜索容器。')
      setRuntime(appendLogs(runtime, ['交战中不能搜索容器。']))
      return
    }
    if (!currentContainer) {
      setRaidFeedback('当前位置没有可搜索容器。')
      setRuntime(appendLogs(runtime, ['当前位置没有可搜索容器。']))
      return
    }
    if (currentContainer.searched) {
      setActiveLoot(currentContainer.items)
      setRaidFeedback(`查看 ${currentContainer.name} 的搜索结果。`)
      setRuntime(appendLogs(runtime, [`查看 ${currentContainer.name} 的搜索结果。`]))
      return
    }
    if (currentContainer.locked) {
      const canUnlock = allRaidItems(runtime.session.inventory).some((item) => item.category === '钥匙' || item.id === 'intel-safe-code')
      if (!canUnlock) {
        setRaidFeedback(`${currentContainer.name} 需要钥匙或密码，当前无法打开。`)
        setRuntime(appendLogs(runtime, [`${currentContainer.name} 需要钥匙或密码，当前无法打开。`]))
        return
      }
    }
    setSearchProgress({ name: currentContainer.name, remaining: currentContainer.searchTurns, total: currentContainer.searchTurns })
    setRaidFeedback(`开始搜索 ${currentContainer.name}。`)
    setRuntime(appendLogs(runtime, [`开始搜索 ${currentContainer.name}。`]))
  }

  const handleContinueSearch = () => {
    if (!runtime || !searchProgress || !currentContainer) return
    if (searchProgress.remaining > 1) {
      const nextProgress = { ...searchProgress, remaining: searchProgress.remaining - 1 }
      setSearchProgress(nextProgress)
      setRaidFeedback(`搜索中，剩余 ${nextProgress.remaining} 回合。`)
      const nextRuntime = appendLogs(
        {
          ...runtime,
          session: {
            ...runtime.session,
            turn: runtime.session.turn + 1,
          },
        },
        [`搜索中，剩余 ${nextProgress.remaining} 回合。`],
      )
      setRuntime(nextRuntime)
      return
    }
    const foundLoot = currentContainer.items
    const highValue = foundLoot.filter((item) => item.rarity === '金色' || item.rarity === '红色')
    const logs = [`${currentContainer.name} 搜索完成，发现 ${foundLoot.length} 件物资。`, ...highValue.map((item) => `高价值物资发现：${item.rarity} ${item.name}！`)]
    const markedRuntime = updateCurrentCell(
      {
        ...runtime,
        session: {
          ...runtime.session,
          turn: runtime.session.turn + 1,
        },
      },
      (cell) => ({
        ...cell,
        lootContainer: cell.lootContainer ? { ...cell.lootContainer, searched: true } : undefined,
      }),
    )
    setSearchProgress(undefined)
    setActiveLoot(foundLoot)
    setRaidFeedback(`${currentContainer.name} 搜索完成，发现 ${foundLoot.length} 件物资。`)
    finishMoveSideEffects(appendLogs(markedRuntime, logs))
  }

  const handlePickup = (item: InventoryItem, target?: InventoryTarget) => {
    if (!runtime) return
    let placedTarget = target
    let pickup: ReturnType<typeof addItemToTarget>
    if (target) {
      pickup = addItemToTarget(runtime.session.inventory, target, item, runtime.loadout)
    } else {
      const autoPickup = autoAddItem(runtime.session.inventory, item, runtime.loadout)
      pickup = autoPickup
      placedTarget = autoPickup.target
    }
    if (!pickup.ok) {
      setRaidFeedback(`无法拾取 ${item.name}：${pickup.reason ?? '空间不足。'}`)
      setRuntime(appendLogs(runtime, [`无法拾取 ${item.name}：${pickup.reason ?? '空间不足。'}`]))
      return
    }
    const nextLoot = activeLoot.filter((lootItem) => lootItem.instanceId !== item.instanceId)
    const targetLabel = placedTarget ? containerLabel(placedTarget) : '容器'
    const nextRuntime = updateCurrentCell(
      {
        ...runtime,
        session: {
          ...runtime.session,
          inventory: pickup.inventory,
          carriedWeight: inventoryWeight(allRaidItems(pickup.inventory)),
        },
      },
      (cell) => ({
        ...cell,
        lootContainer: cell.lootContainer
          ? {
              ...cell.lootContainer,
              items: cell.lootContainer.items.filter((lootItem) => lootItem.instanceId !== item.instanceId),
            }
          : undefined,
      }),
    )
    const logs = [`已将 ${item.name} 放入${targetLabel}。`]
    if (item.rarity === '金色' || item.rarity === '红色') logs.push(`醒目提示：${item.rarity}物资 ${item.name} 已入包，优先撤离。`)
    setActiveLoot(nextLoot)
    setRaidFeedback(`已将 ${item.name} 放入${targetLabel}。`)
    setRuntime(appendLogs(nextRuntime, logs))
  }

  const handleEquipLootWeapon = (item: InventoryItem) => {
    if (!runtime) return
    const weapon = getWeaponFromLoot(item)
    if (!weapon) {
      setRaidFeedback(`${item.name} 不能作为武器装备。`)
      setRuntime(appendLogs(runtime, [`${item.name} 不能作为武器装备。`]))
      return
    }
    const equip = equipWeaponInLoadout(runtime.loadout, weapon)
    let nextInventory = runtime.session.inventory
    if (equip.replaced) {
      const replacedLoot = createWeaponLoot(equip.replaced)
      const placement = autoAddItem(nextInventory, replacedLoot, equip.loadout)
      if (!placement.ok) {
        setRaidFeedback(`无法装备 ${weapon.name}：替换下来的 ${equip.replaced.name} 无处存放。${placement.reason ?? ''}`)
        setRuntime(appendLogs(runtime, [`无法装备 ${weapon.name}：替换下来的 ${equip.replaced.name} 无处存放。`]))
        return
      }
      nextInventory = placement.inventory
    }
    const nextLoot = activeLoot.filter((lootItem) => lootItem.instanceId !== item.instanceId)
    const nextRuntime = updateCurrentCell(
      updateRaidInventory(
        {
          ...runtime,
          loadout: equip.loadout,
        },
        nextInventory,
      ),
      (cell) => ({
        ...cell,
        lootContainer: cell.lootContainer
          ? {
              ...cell.lootContainer,
              items: cell.lootContainer.items.filter((lootItem) => lootItem.instanceId !== item.instanceId),
            }
          : undefined,
      }),
    )
    setActiveLoot(nextLoot)
    setRaidFeedback(`已装备 ${weapon.name} 到${equip.slot === 'pistol' ? '手枪' : equip.slot === 'primary1' ? '主武器 1' : '主武器 2'}。`)
    setRuntime(appendLogs(nextRuntime, [`已装备 ${weapon.name}。${equip.replaced ? `替换下来的 ${equip.replaced.name} 已放入行动容器。` : ''}`]))
  }

  const handleMoveInventoryItem = (from: InventoryTarget, to: InventoryTarget, item: InventoryItem) => {
    if (!runtime) return
    const move = moveItemToTarget(runtime.session.inventory, from, to, item, runtime.loadout)
    if (!move.ok) {
      setRaidFeedback(`无法移动 ${item.name}：${move.reason ?? '容器空间不足。'}`)
      setRuntime(appendLogs(runtime, [`无法移动 ${item.name}：${move.reason ?? '容器空间不足。'}`]))
      return
    }
    setRaidFeedback(`已将 ${item.name} 从${containerLabel(from)}移动到${containerLabel(to)}。`)
    setRuntime(appendLogs(updateRaidInventory(runtime, move.inventory), [`已将 ${item.name} 从${containerLabel(from)}移动到${containerLabel(to)}。`]))
  }

  const handleDropInventoryItem = (target: InventoryTarget, item: InventoryItem) => {
    if (!runtime) return
    if ((item.rarity === '金色' || item.rarity === '红色') && !window.confirm(`确认丢弃 ${item.rarity}物资 ${item.name}？丢弃后不会进入仓库。`)) {
      setRaidFeedback(`已取消丢弃 ${item.name}。`)
      return
    }
    const drop = dropItemFromInventory(runtime.session.inventory, target, item.instanceId)
    if (!drop.ok) {
      setRaidFeedback(drop.reason ?? `无法丢弃 ${item.name}。`)
      setRuntime(appendLogs(runtime, [drop.reason ?? `无法丢弃 ${item.name}。`]))
      return
    }
    setRaidFeedback(`已丢弃 ${item.name}，该物品不会进入仓库。`)
    setRuntime(appendLogs(updateRaidInventory(runtime, drop.inventory), [`已丢弃 ${item.name}。`]))
  }

  const handleCombatAction = (action: CombatAction) => {
    if (!runtime || !combat) return
    const resolution = resolveCombatAction(combat, action, runtime.session.condition, runtime.loadout, runtime.session.inventory)
    setRaidFeedback(resolution.logs[resolution.logs.length - 1] ?? `${action} 已执行。`)
    const nextRuntime = appendLogs(
      {
        ...runtime,
        loadout: resolution.loadout,
        session: {
          ...runtime.session,
          inventory: resolution.inventory ?? runtime.session.inventory,
          condition: resolution.condition,
          turn: runtime.session.turn + 1,
          noise: runtime.session.noise,
          carriedWeight: inventoryWeight(allRaidItems(resolution.inventory ?? runtime.session.inventory)),
        },
      },
      resolution.logs,
    )
    if (resolution.defeatedPlayer) {
      failRaid(nextRuntime, [])
      return
    }
    if (resolution.escaped || resolution.defeatedEnemy) {
      setCombat(undefined)
      setRaidFeedback(resolution.escaped ? '已脱离战斗。' : '战斗结束。')
      setRuntime(nextRuntime)
      return
    }
    setCombat(resolution.combat)
    if (isOutOfTime(nextRuntime)) {
      failRaid(nextRuntime, ['行动时间耗尽，未能撤离。'])
      return
    }
    setRuntime(nextRuntime)
  }

  const handleExtract = () => {
    if (!runtime || !currentExtraction) {
      if (runtime) setRuntime(appendLogs(runtime, ['当前位置不是撤离点。']))
      if (runtime) setRaidFeedback('当前位置不是撤离点。')
      return
    }
    if (combat) {
      setRaidFeedback('交战中无法撤离。')
      setRuntime(appendLogs(runtime, ['交战中无法撤离。']))
      return
    }
    const check = checkExtraction(currentExtraction, runtime.session.inventory, runtime.loadout, profile.hafCoins)
    if (!check.ok) {
      setRaidFeedback(`无法撤离：${check.reason ?? '条件未满足。'}`)
      setRuntime(appendLogs(runtime, [`无法撤离：${check.reason ?? '条件未满足。'}`]))
      return
    }
    const remaining = currentExtraction.remainingWait ?? currentExtraction.waitTurns
    if (remaining > 0) {
      const nextExtraction = { ...currentExtraction, remainingWait: remaining - 1 }
      const generatedMap = {
        ...runtime.generatedMap,
        extractions: runtime.generatedMap.extractions.map((point) => (point.id === nextExtraction.id ? nextExtraction : point)),
      }
      const nextRuntime = appendLogs(
        {
          ...runtime,
          generatedMap,
          session: {
            ...runtime.session,
            turn: runtime.session.turn + 1,
          },
        },
        [remaining === currentExtraction.waitTurns ? `开始撤离：${currentExtraction.name}，需要等待 ${remaining} 回合。` : `撤离等待中，剩余 ${remaining - 1} 回合。`],
      )
      if (remaining - 1 <= 0) {
        succeedRaid(nextRuntime, nextExtraction, [`${currentExtraction.name} 撤离完成。`])
        return
      }
      const cell = getCellAt(nextRuntime.generatedMap, nextRuntime.session.position)
      const encounter = cell ? maybeCreateEncounter(cell, nextRuntime.session.map) : undefined
      if (encounter) {
        setCombat(encounter)
        setRaidFeedback(`撤离等待引来敌人：${encounter.enemy.name}。`)
        setRuntime(appendLogs(nextRuntime, [`撤离等待引来敌人：${encounter.enemy.name}。`]))
        return
      }
      setRaidFeedback(`撤离等待中，剩余 ${remaining - 1} 回合。`)
      setRuntime(nextRuntime)
      return
    }
    succeedRaid(runtime, currentExtraction, [`从 ${currentExtraction.name} 成功撤离。`])
  }

  const handleSellAll = () => {
    setProfile((current) => sellAllStash(current))
    setMessage('已出售仓库物资。')
  }

  const handleEquipStashWeapon = (item: InventoryItem) => {
    const weapon = getWeaponFromLoot(item)
    if (!weapon) {
      setMessage(`${item.name} 不能作为武器装备。`)
      return
    }
    setProfile((current) => {
      const equip = equipWeaponInLoadout(current.loadout, weapon)
      const nextStash = current.stash.filter((stashItem) => stashItem.instanceId !== item.instanceId)
      if (equip.replaced) nextStash.push(createWeaponLoot(equip.replaced))
      setMessage(`已从仓库装备 ${weapon.name}。${equip.replaced ? `替换下来的 ${equip.replaced.name} 已回到仓库。` : ''}`)
      return {
        ...current,
        stash: nextStash,
        loadout: equip.loadout,
        updatedAt: Date.now(),
      }
    })
  }

  const handleBuyBasicKit = () => {
    const purchase = purchaseBasicKit(profile)
    setProfile(purchase.profile)
    setMessage(purchase.message)
  }

  const handleReset = () => {
    setProfile(resetProfile())
    setMessage('存档已重置。')
    setScreen('base')
  }

  if (screen === 'loadout') {
    return <LoadoutScreen profile={profile} onSetLoadout={setLoadout} onBuyLoadoutChange={buyLoadoutChange} onBack={() => setScreen('base')} />
  }
  if (screen === 'mapSelect') {
    return <MapSelectScreen profile={profile} onSelectMap={handleStartRaid} onBack={() => setScreen('base')} />
  }
  if (screen === 'raid' && runtime) {
    return (
      <RaidScreen
        runtime={runtime}
        combat={combat}
        currentExtraction={currentExtraction}
        currentContainerName={currentContainer?.name}
        containerLocked={currentContainer?.locked}
        containerSearched={currentContainer?.searched}
        searchProgress={searchProgress}
        activeLoot={activeLoot}
        feedback={raidFeedback}
        onMove={handleMove}
        onStartSearch={handleStartSearch}
        onContinueSearch={handleContinueSearch}
        onPickup={handlePickup}
        onEquipLootWeapon={handleEquipLootWeapon}
        onCombatAction={handleCombatAction}
        onMoveInventoryItem={handleMoveInventoryItem}
        onDropInventoryItem={handleDropInventoryItem}
        onExtract={handleExtract}
        onAbort={() => failRaid(runtime, ['你主动放弃行动，未放入安全箱的物资全部丢失。'])}
      />
    )
  }
  if (screen === 'result' && result) {
    return <ResultScreen result={result} onBackToBase={() => setScreen('base')} />
  }
  return (
    <BaseScreen
      profile={profile}
      message={message}
      onOpenLoadout={() => setScreen('loadout')}
      onOpenMapSelect={() => setScreen('mapSelect')}
      onSellAll={handleSellAll}
      onEquipStashWeapon={handleEquipStashWeapon}
      onBuyBasicKit={handleBuyBasicKit}
      onReset={handleReset}
    />
  )
}
