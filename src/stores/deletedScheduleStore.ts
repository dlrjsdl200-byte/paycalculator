import { create } from 'zustand'
import type { DeletedSchedule } from '@/types'
import { loadFromStorage, saveToStorage } from '@/lib/storage'

const STORAGE_KEY = 'paycalculator_deleted_schedules'

interface DeletedScheduleStore {
  deletedSchedules: DeletedSchedule[]
  addDeletedSchedule: (employeeId: string, date: string) => void
  removeDeletedSchedule: (employeeId: string, date: string) => void
  isDeleted: (employeeId: string, date: string) => boolean
  clearDeletedSchedules: () => void
  setDeletedSchedules: (schedules: DeletedSchedule[]) => void
}

export const useDeletedScheduleStore = create<DeletedScheduleStore>((set, get) => ({
  deletedSchedules: loadFromStorage<DeletedSchedule[]>(STORAGE_KEY, []),

  addDeletedSchedule: (employeeId, date) =>
    set((state) => {
      // 이미 존재하는지 확인
      const exists = state.deletedSchedules.some(
        (d) => d.employeeId === employeeId && d.date === date
      )
      if (exists) return state

      const updated = [...state.deletedSchedules, { employeeId, date }]
      saveToStorage(STORAGE_KEY, updated)
      return { deletedSchedules: updated }
    }),

  removeDeletedSchedule: (employeeId, date) =>
    set((state) => {
      const updated = state.deletedSchedules.filter(
        (d) => !(d.employeeId === employeeId && d.date === date)
      )
      saveToStorage(STORAGE_KEY, updated)
      return { deletedSchedules: updated }
    }),

  isDeleted: (employeeId, date) => {
    return get().deletedSchedules.some(
      (d) => d.employeeId === employeeId && d.date === date
    )
  },

  clearDeletedSchedules: () =>
    set(() => {
      saveToStorage(STORAGE_KEY, [])
      return { deletedSchedules: [] }
    }),

  setDeletedSchedules: (schedules) =>
    set(() => {
      saveToStorage(STORAGE_KEY, schedules)
      return { deletedSchedules: schedules }
    }),
}))
