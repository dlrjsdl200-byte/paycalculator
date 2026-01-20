const STORAGE_KEYS = {
  EMPLOYEES: 'paycalculator_employees',
  WORK_RECORDS: 'paycalculator_work_records',
  SETTINGS: 'paycalculator_settings',
} as const

export function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key)
    return item ? JSON.parse(item) : defaultValue
  } catch {
    return defaultValue
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.error('Failed to save to localStorage:', error)
  }
}

export function clearStorage(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    localStorage.removeItem(key)
  })
}

export { STORAGE_KEYS }
