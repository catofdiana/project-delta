import type { PlayerProfile } from '../types/player'
import { createDefaultProfile } from './gameState'

const STORAGE_KEY = 'delta-fire-zone-text-save-v1'

export const loadProfile = (): PlayerProfile => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultProfile()
    const parsed = JSON.parse(raw) as PlayerProfile
    if (!parsed.loadout || typeof parsed.hafCoins !== 'number') return createDefaultProfile()
    return parsed
  } catch {
    return createDefaultProfile()
  }
}

export const saveProfile = (profile: PlayerProfile) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...profile, updatedAt: Date.now() }))
}

export const resetProfile = () => {
  window.localStorage.removeItem(STORAGE_KEY)
  return createDefaultProfile()
}
