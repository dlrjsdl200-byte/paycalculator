import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  getDay,
} from 'date-fns'
import type { Employee, WorkRecord, DayOfWeek, DeletedSchedule } from '@/types'
import { calculateWorkMinutes } from './dateUtils'

// Date의 getDay() 결과를 DayOfWeek로 변환
const DAY_INDEX_TO_DAY: DayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export interface GenerateScheduleResult {
  created: number
  skippedExisting: number
  skippedDeleted: number
  records: Omit<WorkRecord, 'id'>[]
}

/**
 * 특정 월의 고정 스케줄 기반 근무 기록 생성
 *
 * @param year 연도
 * @param month 월 (1-12)
 * @param employees 직원 목록
 * @param existingRecords 기존 근무 기록
 * @param deletedSchedules 삭제된 스케줄 목록 (자동 생성 제외)
 * @returns 생성된 근무 기록 (id 제외)
 */
export function generateMonthlySchedule(
  year: number,
  month: number,
  employees: Employee[],
  existingRecords: WorkRecord[],
  deletedSchedules: DeletedSchedule[] = []
): GenerateScheduleResult {
  const monthStart = startOfMonth(new Date(year, month - 1))
  const monthEnd = endOfMonth(monthStart)
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // 기존 근무 기록을 빠르게 조회하기 위한 Set
  const existingRecordKeys = new Set(
    existingRecords.map((r) => `${r.employeeId}_${r.date}`)
  )

  // 삭제된 스케줄을 빠르게 조회하기 위한 Set
  const deletedKeys = new Set(
    deletedSchedules.map((d) => `${d.employeeId}_${d.date}`)
  )

  const newRecords: Omit<WorkRecord, 'id'>[] = []
  let skippedExisting = 0
  let skippedDeleted = 0

  // 고정 스케줄이 있는 직원들만 필터링
  const employeesWithSchedule = employees.filter(
    (emp) => emp.fixedSchedule?.enabled
  )

  for (const employee of employeesWithSchedule) {
    const weekly = employee.fixedSchedule!.weekly

    for (const date of daysInMonth) {
      const dayOfWeek = DAY_INDEX_TO_DAY[getDay(date)]
      const daySchedule = weekly[dayOfWeek]

      // 해당 요일에 스케줄이 없거나 비활성화된 경우 건너뛰기
      if (!daySchedule?.enabled) continue

      const dateStr = format(date, 'yyyy-MM-dd')
      const recordKey = `${employee.id}_${dateStr}`

      // 이미 기록이 있으면 건너뛰기
      if (existingRecordKeys.has(recordKey)) {
        skippedExisting++
        continue
      }

      // 삭제된 스케줄이면 건너뛰기
      if (deletedKeys.has(recordKey)) {
        skippedDeleted++
        continue
      }

      // 근무 시간 계산
      const workMinutes = calculateWorkMinutes(
        daySchedule.startTime,
        daySchedule.endTime,
        daySchedule.breakMinutes
      )

      newRecords.push({
        employeeId: employee.id,
        date: dateStr,
        startTime: daySchedule.startTime,
        endTime: daySchedule.endTime,
        breakMinutes: daySchedule.breakMinutes,
        workMinutes,
      })
    }
  }

  return {
    created: newRecords.length,
    skippedExisting,
    skippedDeleted,
    records: newRecords,
  }
}

/**
 * 고정 스케줄이 설정된 직원 수 반환
 */
export function countEmployeesWithSchedule(employees: Employee[]): number {
  return employees.filter((emp) => emp.fixedSchedule?.enabled).length
}
