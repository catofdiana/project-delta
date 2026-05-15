import type { LootContainerType } from '../types/item'
import type { CellType, GeneratedRaidMap, MapCell, Position, RaidMap } from '../types/map'
import { chance, pickOne } from '../utils/random'
import { createLootContainer } from './lootSystem'

type AreaSpec = {
  name: string
  x: number
  y: number
  w: number
  h: number
  type: CellType
}

const areasByMap: Record<string, AreaSpec[]> = {
  'zero-dam': [
    { name: '行政辖区', x: 5, y: 2, w: 4, h: 3, type: 'safeRoom' },
    { name: '水泥厂', x: 1, y: 7, w: 4, h: 3, type: 'loot' },
    { name: '游客中心', x: 11, y: 2, w: 3, h: 3, type: 'office' },
    { name: '军营', x: 10, y: 7, w: 4, h: 3, type: 'weaponCache' },
    { name: '主变电站', x: 2, y: 2, w: 2, h: 3, type: 'serverRoom' },
    { name: '坝顶巡逻线', x: 6, y: 8, w: 3, h: 2, type: 'enemyPatrol' },
  ],
  'longbow-valley': [
    { name: '钻石皇后酒店', x: 13, y: 2, w: 5, h: 4, type: 'highValueLoot' },
    { name: '哈夫克雷达站', x: 3, y: 1, w: 4, h: 3, type: 'serverRoom' },
    { name: '阿米亚小镇', x: 7, y: 8, w: 5, h: 4, type: 'loot' },
    { name: '溪谷河道', x: 0, y: 6, w: 22, h: 2, type: 'cover' },
    { name: '山脊狙击线', x: 17, y: 8, w: 4, h: 3, type: 'sniperZone' },
    { name: '废弃营地', x: 2, y: 9, w: 3, h: 3, type: 'medical' },
  ],
  'space-base': [
    { name: '中控楼', x: 7, y: 3, w: 5, h: 4, type: 'bossArea' },
    { name: '蓝室', x: 3, y: 3, w: 3, h: 3, type: 'serverRoom' },
    { name: '黑室', x: 13, y: 3, w: 3, h: 3, type: 'safeRoom' },
    { name: '浮力室', x: 2, y: 9, w: 4, h: 3, type: 'highValueLoot' },
    { name: '离心机室', x: 13, y: 9, w: 4, h: 3, type: 'highValueLoot' },
    { name: '总裁室', x: 8, y: 8, w: 3, h: 2, type: 'lockedRoom' },
    { name: '工业区', x: 0, y: 12, w: 6, h: 3, type: 'loot' },
    { name: '宿舍区', x: 14, y: 12, w: 5, h: 3, type: 'medical' },
  ],
  baksh: [
    { name: '皇家博物馆', x: 6, y: 2, w: 5, h: 4, type: 'bossArea' },
    { name: '巴别塔', x: 13, y: 3, w: 3, h: 5, type: 'serverRoom' },
    { name: '大浴场', x: 2, y: 8, w: 5, h: 3, type: 'safeRoom' },
    { name: '市场巷道', x: 8, y: 9, w: 4, h: 3, type: 'loot' },
    { name: '地下展厅', x: 12, y: 9, w: 4, h: 3, type: 'lockedRoom' },
    { name: '庭院巡逻线', x: 2, y: 2, w: 3, h: 3, type: 'enemyPatrol' },
  ],
  'tide-prison': [
    { name: '核心监区', x: 6, y: 4, w: 6, h: 5, type: 'bossArea' },
    { name: '医疗封锁区', x: 2, y: 10, w: 4, h: 3, type: 'medical' },
    { name: '典狱长办公室', x: 12, y: 3, w: 4, h: 3, type: 'lockedRoom' },
  ],
}

const extractionTemplates: Record<string, Array<Omit<GeneratedRaidMap['extractions'][number], 'position' | 'discovered' | 'remainingWait'>>> = {
  'zero-dam': [
    { id: 'zero-north-road', name: '北侧公路撤离点', type: '固定撤离点', waitTurns: 0, description: '固定撤离点，抵达即可撤离。' },
    { id: 'zero-south-tunnel', name: '南侧隧道撤离点', type: '延迟撤离点', waitTurns: 2, description: '呼叫后等待 2 回合。' },
    { id: 'zero-admin-car', name: '行政区付费车撤离', type: '付费撤离点', waitTurns: 1, cost: 7000, description: '需要支付哈夫币并等待车辆。' },
    { id: 'zero-light-path', name: '轻装山路撤离', type: '条件撤离点', waitTurns: 0, maxWeight: 22, description: '负重不超过 22kg 才能通过。' },
  ],
  'longbow-valley': [
    { id: 'longbow-river', name: '河谷桥撤离点', type: '固定撤离点', waitTurns: 0, description: '河谷边缘固定撤离点。' },
    { id: 'longbow-hotel-car', name: '酒店车队撤离', type: '付费撤离点', waitTurns: 1, cost: 12000, description: '付费车撤离，风险较高。' },
    { id: 'longbow-ridge', name: '山脊丢包撤离', type: '丢包撤离点', waitTurns: 0, dropBackpack: true, description: '必须丢弃背包，胸挂和安全箱保留。' },
    { id: 'longbow-radio', name: '雷达站呼叫撤离', type: '延迟撤离点', waitTurns: 3, description: '呼叫后等待 3 回合，可能引来敌人。' },
    { id: 'longbow-town', name: '阿米亚小镇暗门', type: '条件撤离点', waitTurns: 0, needsKey: 'key-hotel', description: '需要酒店房卡作为简化条件。' },
  ],
  'space-base': [
    { id: 'space-launch-road', name: '发射区外侧撤离点', type: '固定撤离点', waitTurns: 0, description: '外侧固定撤离点。' },
    { id: 'space-control-door', name: '中控门禁撤离', type: '条件撤离点', waitTurns: 1, needsKey: 'key-blue-room', description: '需要蓝室门卡并等待门禁开启。' },
    { id: 'space-cargo-lift', name: '货运升降梯撤离', type: '延迟撤离点', waitTurns: 3, description: '等待升降梯期间高概率遭遇敌人。' },
    { id: 'space-drop-bag', name: '通风井丢包撤离', type: '丢包撤离点', waitTurns: 0, dropBackpack: true, description: '必须丢弃背包才能钻出通风井。' },
  ],
  baksh: [
    { id: 'baksh-main-gate', name: '主门撤离点', type: '固定撤离点', waitTurns: 0, description: '巴克什主门固定撤离。' },
    { id: 'baksh-museum-card', name: '博物馆暗门撤离', type: '条件撤离点', waitTurns: 1, needsKey: 'key-museum', description: '需要皇家博物馆钥匙。' },
    { id: 'baksh-bath', name: '大浴场付费撤离', type: '付费撤离点', waitTurns: 1, cost: 15000, description: '付费撤离，等待 1 回合。' },
    { id: 'baksh-babel-roof', name: '巴别塔楼顶撤离', type: '延迟撤离点', waitTurns: 3, description: '呼叫直升机等待 3 回合。' },
  ],
  'tide-prison': [
    { id: 'prison-dock', name: '潮汐码头撤离', type: '延迟撤离点', waitTurns: 4, description: '预留撤离点。' },
    { id: 'prison-medical-door', name: '医疗区暗门', type: '条件撤离点', waitTurns: 1, needsKey: 'key-prison-medical', description: '预留条件撤离点。' },
    { id: 'prison-yard', name: '监区外墙撤离', type: '丢包撤离点', waitTurns: 0, dropBackpack: true, description: '预留丢包撤离点。' },
  ],
}

const extractionPositions: Record<string, Position[]> = {
  'zero-dam': [
    { x: 0, y: 0 },
    { x: 15, y: 11 },
    { x: 15, y: 2 },
    { x: 0, y: 10 },
  ],
  'longbow-valley': [
    { x: 0, y: 7 },
    { x: 21, y: 3 },
    { x: 21, y: 12 },
    { x: 3, y: 0 },
    { x: 9, y: 13 },
  ],
  'space-base': [
    { x: 0, y: 1 },
    { x: 19, y: 2 },
    { x: 19, y: 13 },
    { x: 0, y: 14 },
  ],
  baksh: [
    { x: 0, y: 13 },
    { x: 9, y: 0 },
    { x: 17, y: 10 },
    { x: 17, y: 2 },
  ],
  'tide-prison': [
    { x: 0, y: 15 },
    { x: 17, y: 4 },
    { x: 8, y: 0 },
  ],
}

const cellContainerOptions: Partial<Record<CellType, LootContainerType[]>> = {
  loot: ['行李箱', '工具柜', '电脑机箱'],
  highValueLoot: ['保险柜', '大保险柜', '行李箱'],
  weaponCache: ['武器箱', '大武器箱', '弹药箱'],
  medical: ['医疗箱', '医疗设备柜'],
  office: ['电脑机箱', '保险柜', '行李箱'],
  serverRoom: ['服务器机柜', '电脑机箱'],
  safeRoom: ['保险柜', '大保险柜'],
  bossArea: ['大保险柜', '大武器箱', '服务器机柜'],
  lockedRoom: ['大保险柜', '服务器机柜', '医疗设备柜'],
}

const createBaseCells = (map: RaidMap): MapCell[][] =>
  Array.from({ length: map.size.h }, (_, y) =>
    Array.from({ length: map.size.w }, (_, x) => ({
      id: `${x}-${y}`,
      type: 'empty' as CellType,
      areaName: '野外空地',
      explored: false,
      dangerLevel: 0.05,
    })),
  )

const paintRoads = (cells: MapCell[][], map: RaidMap) => {
  const midY = Math.floor(map.size.h / 2)
  const midX = Math.floor(map.size.w / 2)
  for (let x = 0; x < map.size.w; x += 1) {
    cells[midY][x] = { ...cells[midY][x], type: 'road', areaName: '主路', dangerLevel: 0.08 }
  }
  for (let y = 0; y < map.size.h; y += 1) {
    cells[y][midX] = { ...cells[y][midX], type: 'road', areaName: '联络路', dangerLevel: 0.08 }
  }
}

const paintAreas = (cells: MapCell[][], map: RaidMap) => {
  const specs = areasByMap[map.id] ?? []
  for (const area of specs) {
    for (let y = area.y; y < Math.min(map.size.h, area.y + area.h); y += 1) {
      for (let x = area.x; x < Math.min(map.size.w, area.x + area.w); x += 1) {
        const isHighValue = ['highValueLoot', 'serverRoom', 'safeRoom', 'bossArea', 'lockedRoom'].includes(area.type)
        const isDanger = ['enemyPatrol', 'sniperZone', 'bossArea', 'danger'].includes(area.type)
        const type = area.type === 'enemyPatrol' && chance(0.45) ? 'cover' : area.type
        cells[y][x] = {
          ...cells[y][x],
          type,
          areaName: area.name,
          dangerLevel: isDanger ? 0.5 + map.enemyDensity : isHighValue ? 0.34 + map.enemyDensity * 0.5 : 0.16 + map.enemyDensity * 0.25,
          note: isHighValue ? '高价值区域，搜索收益和交战风险都更高。' : undefined,
        }
      }
    }
  }
}

const addContainers = (cells: MapCell[][], map: RaidMap) => {
  for (const row of cells) {
    for (const cell of row) {
      const options = cellContainerOptions[cell.type]
      if (!options) continue
      const highValue = ['highValueLoot', 'serverRoom', 'safeRoom', 'bossArea', 'lockedRoom'].includes(cell.type)
      const probability = Math.min(0.82, map.lootDensity + (highValue ? map.highValueLootRate : 0))
      if (chance(probability)) {
        cell.lootContainer = createLootContainer(pickOne(options), map, highValue)
      }
    }
  }
}

const addExtractions = (cells: MapCell[][], map: RaidMap): GeneratedRaidMap['extractions'] => {
  const templates = extractionTemplates[map.id] ?? []
  const positions = extractionPositions[map.id] ?? []
  return templates.slice(0, map.extractionCount).map((template, index) => {
    const position = positions[index] ?? { x: index, y: 0 }
    cells[position.y][position.x] = {
      ...cells[position.y][position.x],
      type: 'extraction',
      areaName: template.name,
      dangerLevel: template.type === '延迟撤离点' ? 0.35 : 0.12,
      extractionId: template.id,
      note: template.description,
    }
    return {
      ...template,
      position,
      discovered: false,
    }
  })
}

export const revealAround = (cells: MapCell[][], position: Position, radius = 1): MapCell[][] =>
  cells.map((row, y) =>
    row.map((cell, x) =>
      Math.abs(position.x - x) <= radius && Math.abs(position.y - y) <= radius
        ? {
            ...cell,
            explored: true,
          }
        : cell,
    ),
  )

export const generateRaidMap = (map: RaidMap): GeneratedRaidMap => {
  const cells = createBaseCells(map)
  paintRoads(cells, map)
  paintAreas(cells, map)
  addContainers(cells, map)
  const extractions = addExtractions(cells, map)
  const spawn = { x: Math.floor(map.size.w / 2), y: map.size.h - 2 }
  cells[spawn.y][spawn.x] = { ...cells[spawn.y][spawn.x], explored: true, areaName: '行动出生点', type: 'road' }
  return {
    template: map,
    cells: revealAround(cells, spawn, 1),
    spawn,
    extractions,
  }
}
