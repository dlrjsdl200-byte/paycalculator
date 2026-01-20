import { format } from 'date-fns'
import type { Employee, WorkRecord, Settings, WeeklyOverride } from '@/types'

export interface BackupData {
  version: string
  exportedAt: string
  employees: Employee[]
  workRecords: WorkRecord[]
  settings: Partial<Settings>
  weeklyOverrides: WeeklyOverride[]
}

const BACKUP_VERSION = '1.0'

/**
 * 모든 데이터를 JSON 파일로 내보내기
 */
export function exportBackup(
  employees: Employee[],
  workRecords: WorkRecord[],
  settings: Partial<Settings>,
  weeklyOverrides: WeeklyOverride[]
): void {
  const backupData: BackupData = {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    employees,
    workRecords,
    settings,
    weeklyOverrides,
  }

  const jsonString = JSON.stringify(backupData, null, 2)
  const blob = new Blob([jsonString], { type: 'application/json' })
  const url = URL.createObjectURL(blob)

  const dateStr = format(new Date(), 'yyyy-MM-dd')
  const filename = `알바급여_백업_${dateStr}.json`

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * JSON 파일에서 데이터 읽기
 */
export function readBackupFile(file: File): Promise<BackupData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (event) => {
      try {
        const content = event.target?.result as string
        const data = JSON.parse(content) as BackupData

        // 기본적인 유효성 검사
        if (!data.employees || !Array.isArray(data.employees)) {
          throw new Error('유효하지 않은 백업 파일입니다: employees 데이터 없음')
        }
        if (!data.workRecords || !Array.isArray(data.workRecords)) {
          throw new Error('유효하지 않은 백업 파일입니다: workRecords 데이터 없음')
        }

        resolve(data)
      } catch (error) {
        reject(error)
      }
    }

    reader.onerror = () => {
      reject(new Error('파일을 읽는 중 오류가 발생했습니다.'))
    }

    reader.readAsText(file)
  })
}

/**
 * 백업 데이터 유효성 검증
 */
export function validateBackupData(data: BackupData): { valid: boolean; message: string } {
  if (!data.version) {
    return { valid: false, message: '버전 정보가 없습니다.' }
  }

  if (!data.employees || !Array.isArray(data.employees)) {
    return { valid: false, message: '직원 데이터가 유효하지 않습니다.' }
  }

  if (!data.workRecords || !Array.isArray(data.workRecords)) {
    return { valid: false, message: '근무 기록 데이터가 유효하지 않습니다.' }
  }

  return {
    valid: true,
    message: `직원 ${data.employees.length}명, 근무기록 ${data.workRecords.length}건`,
  }
}
