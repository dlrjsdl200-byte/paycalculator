import { create } from 'zustand'
import type { Employee, EmployeeColor } from '@/types'
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '@/lib/storage'

// 직원 고유 색상 팔레트 (파스텔톤 배경 + 진한 글자)
const EMPLOYEE_COLORS: EmployeeColor[] = [
  { bg: '#FEE2E2', text: '#DC2626' }, // 빨강
  { bg: '#DBEAFE', text: '#2563EB' }, // 파랑
  { bg: '#DCFCE7', text: '#16A34A' }, // 초록
  { bg: '#FEF3C7', text: '#D97706' }, // 주황
  { bg: '#EDE9FE', text: '#7C3AED' }, // 보라
  { bg: '#FCE7F3', text: '#DB2777' }, // 분홍
  { bg: '#CFFAFE', text: '#0891B2' }, // 청록
  { bg: '#FEF9C3', text: '#CA8A04' }, // 노랑
  { bg: '#F3E8FF', text: '#9333EA' }, // 라벤더
  { bg: '#FFEDD5', text: '#EA580C' }, // 오렌지
]

// 다음 색상 인덱스 가져오기
const getNextColor = (employees: Employee[]): EmployeeColor => {
  const usedColors = new Set(employees.map(e => e.color?.bg))
  // 사용되지 않은 색상 찾기
  const availableColor = EMPLOYEE_COLORS.find(c => !usedColors.has(c.bg))
  if (availableColor) return availableColor
  // 모든 색상이 사용 중이면 순서대로 재사용
  return EMPLOYEE_COLORS[employees.length % EMPLOYEE_COLORS.length]
}

interface EmployeeStore {
  employees: Employee[]
  addEmployee: (employee: Omit<Employee, 'id' | 'createdAt' | 'color' | 'order'>) => void
  updateEmployee: (id: string, employee: Partial<Employee>) => void
  deleteEmployee: (id: string) => void
  getEmployee: (id: string) => Employee | undefined
  setEmployees: (employees: Employee[]) => void
  reorderEmployees: (fromIndex: number, toIndex: number) => void
}

// 기존 직원들에게 색상 및 order 자동 부여
const initializeEmployees = (employees: Employee[]): Employee[] => {
  const usedColors = new Set<string>()
  let hasChanges = false

  const updatedEmployees = employees.map((emp, index) => {
    let updated = { ...emp }

    // 색상이 없거나 이미 사용된 색상인 경우 새로 부여
    if (!emp.color || usedColors.has(emp.color.bg)) {
      hasChanges = true
      const availableColor = EMPLOYEE_COLORS.find(c => !usedColors.has(c.bg))
      const newColor = availableColor || EMPLOYEE_COLORS[index % EMPLOYEE_COLORS.length]
      usedColors.add(newColor.bg)
      updated = { ...updated, color: newColor }
    } else {
      usedColors.add(emp.color.bg)
    }

    // order가 없으면 인덱스 기반으로 부여
    if (typeof emp.order !== 'number') {
      hasChanges = true
      updated = { ...updated, order: index }
    }

    return updated
  })

  // 변경사항이 있으면 저장
  if (hasChanges) {
    saveToStorage(STORAGE_KEYS.EMPLOYEES, updatedEmployees)
  }

  // order 순으로 정렬해서 반환
  return updatedEmployees.sort((a, b) => a.order - b.order)
}

const loadedEmployees = loadFromStorage<Employee[]>(STORAGE_KEYS.EMPLOYEES, [])
const initializedEmployees = initializeEmployees(loadedEmployees)

export const useEmployeeStore = create<EmployeeStore>((set, get) => ({
  employees: initializedEmployees,

  addEmployee: (employeeData) =>
    set((state) => {
      const maxOrder = state.employees.reduce((max, e) => Math.max(max, e.order), -1)
      const newEmployee: Employee = {
        ...employeeData,
        id: crypto.randomUUID(),
        color: getNextColor(state.employees),
        order: maxOrder + 1,
        createdAt: new Date().toISOString(),
      }
      const updated = [...state.employees, newEmployee]
      saveToStorage(STORAGE_KEYS.EMPLOYEES, updated)
      return { employees: updated }
    }),

  updateEmployee: (id, employeeData) =>
    set((state) => {
      const updated = state.employees.map((emp) =>
        emp.id === id ? { ...emp, ...employeeData } : emp
      )
      saveToStorage(STORAGE_KEYS.EMPLOYEES, updated)
      return { employees: updated }
    }),

  deleteEmployee: (id) =>
    set((state) => {
      const updated = state.employees.filter((emp) => emp.id !== id)
      saveToStorage(STORAGE_KEYS.EMPLOYEES, updated)
      return { employees: updated }
    }),

  getEmployee: (id) => {
    return get().employees.find((emp) => emp.id === id)
  },

  setEmployees: (employees) =>
    set(() => {
      saveToStorage(STORAGE_KEYS.EMPLOYEES, employees)
      return { employees }
    }),

  reorderEmployees: (fromIndex, toIndex) =>
    set((state) => {
      const employees = [...state.employees]
      const [moved] = employees.splice(fromIndex, 1)
      employees.splice(toIndex, 0, moved)

      // order 값 재할당
      const updated = employees.map((emp, index) => ({
        ...emp,
        order: index,
      }))

      saveToStorage(STORAGE_KEYS.EMPLOYEES, updated)
      return { employees: updated }
    }),
}))
