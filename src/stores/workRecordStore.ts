import { create } from 'zustand'
import type { WorkRecord } from '@/types'
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '@/lib/storage'

interface WorkRecordStore {
  records: WorkRecord[]
  addRecord: (record: Omit<WorkRecord, 'id'>) => void
  updateRecord: (id: string, record: Partial<WorkRecord>) => void
  deleteRecord: (id: string) => void
  getRecordsByDate: (date: string) => WorkRecord[]
  getRecordsByEmployee: (employeeId: string) => WorkRecord[]
  getRecordsByMonth: (year: number, month: number) => WorkRecord[]
  getRecordsByEmployeeAndMonth: (
    employeeId: string,
    year: number,
    month: number
  ) => WorkRecord[]
  setRecords: (records: WorkRecord[]) => void
}

export const useWorkRecordStore = create<WorkRecordStore>((set, get) => ({
  records: loadFromStorage<WorkRecord[]>(STORAGE_KEYS.WORK_RECORDS, []),

  addRecord: (recordData) =>
    set((state) => {
      const newRecord: WorkRecord = {
        ...recordData,
        id: crypto.randomUUID(),
      }
      const updated = [...state.records, newRecord]
      saveToStorage(STORAGE_KEYS.WORK_RECORDS, updated)
      return { records: updated }
    }),

  updateRecord: (id, recordData) =>
    set((state) => {
      const updated = state.records.map((rec) =>
        rec.id === id ? { ...rec, ...recordData } : rec
      )
      saveToStorage(STORAGE_KEYS.WORK_RECORDS, updated)
      return { records: updated }
    }),

  deleteRecord: (id) =>
    set((state) => {
      const updated = state.records.filter((rec) => rec.id !== id)
      saveToStorage(STORAGE_KEYS.WORK_RECORDS, updated)
      return { records: updated }
    }),

  getRecordsByDate: (date) => {
    return get().records.filter((rec) => rec.date === date)
  },

  getRecordsByEmployee: (employeeId) => {
    return get().records.filter((rec) => rec.employeeId === employeeId)
  },

  getRecordsByMonth: (year, month) => {
    const monthStr = `${year}-${String(month).padStart(2, '0')}`
    return get().records.filter((rec) => rec.date.startsWith(monthStr))
  },

  getRecordsByEmployeeAndMonth: (employeeId, year, month) => {
    const monthStr = `${year}-${String(month).padStart(2, '0')}`
    return get().records.filter(
      (rec) => rec.employeeId === employeeId && rec.date.startsWith(monthStr)
    )
  },

  setRecords: (records) =>
    set(() => {
      saveToStorage(STORAGE_KEYS.WORK_RECORDS, records)
      return { records }
    }),
}))
