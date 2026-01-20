import { create } from 'zustand'
import type { WeeklyOverride } from '@/types'
import { loadFromStorage, saveToStorage } from '@/lib/storage'

const STORAGE_KEY = 'paycalculator_weekly_overrides'

interface WeeklyOverrideStore {
  overrides: WeeklyOverride[]
  setForceHolidayPay: (employeeId: string, weekStart: string, force: boolean) => void
  getOverride: (employeeId: string, weekStart: string) => WeeklyOverride | undefined
  isForceHolidayPay: (employeeId: string, weekStart: string) => boolean
  setOverrides: (overrides: WeeklyOverride[]) => void
}

export const useWeeklyOverrideStore = create<WeeklyOverrideStore>((set, get) => ({
  overrides: loadFromStorage<WeeklyOverride[]>(STORAGE_KEY, []),

  setForceHolidayPay: (employeeId, weekStart, force) =>
    set((state) => {
      const existingIndex = state.overrides.findIndex(
        (o) => o.employeeId === employeeId && o.weekStart === weekStart
      )

      let updated: WeeklyOverride[]

      if (existingIndex >= 0) {
        if (force) {
          // 업데이트
          updated = state.overrides.map((o, i) =>
            i === existingIndex ? { ...o, forceHolidayPay: force } : o
          )
        } else {
          // 삭제 (force가 false면 기록 불필요)
          updated = state.overrides.filter((_, i) => i !== existingIndex)
        }
      } else if (force) {
        // 새로 추가
        updated = [
          ...state.overrides,
          {
            id: crypto.randomUUID(),
            employeeId,
            weekStart,
            forceHolidayPay: force,
          },
        ]
      } else {
        return state
      }

      saveToStorage(STORAGE_KEY, updated)
      return { overrides: updated }
    }),

  getOverride: (employeeId, weekStart) => {
    return get().overrides.find(
      (o) => o.employeeId === employeeId && o.weekStart === weekStart
    )
  },

  isForceHolidayPay: (employeeId, weekStart) => {
    const override = get().getOverride(employeeId, weekStart)
    return override?.forceHolidayPay ?? false
  },

  setOverrides: (overrides) =>
    set(() => {
      saveToStorage(STORAGE_KEY, overrides)
      return { overrides }
    }),
}))
