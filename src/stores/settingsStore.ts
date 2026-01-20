import { create } from 'zustand'
import type { Settings } from '@/types'
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '@/lib/storage'

const DEFAULT_SETTINGS: Settings = {
  defaultHourlyWage: 10320, // 2026년 최저시급
  enableWeeklyHolidayPay: true,
  defaultBreakMinutes: 0,
  weekStartDay: 'monday',
}

interface SettingsStore extends Settings {
  updateSettings: (settings: Partial<Settings>) => void
  resetSettings: () => void
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  ...loadFromStorage<Settings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS),

  updateSettings: (newSettings) =>
    set((state) => {
      const updated = { ...state, ...newSettings }
      saveToStorage(STORAGE_KEYS.SETTINGS, {
        defaultHourlyWage: updated.defaultHourlyWage,
        enableWeeklyHolidayPay: updated.enableWeeklyHolidayPay,
        defaultBreakMinutes: updated.defaultBreakMinutes,
        weekStartDay: updated.weekStartDay,
      })
      return updated
    }),

  resetSettings: () => {
    saveToStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS)
    set(DEFAULT_SETTINGS)
  },
}))
