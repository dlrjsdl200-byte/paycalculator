import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  startOfMonth,
  endOfMonth,
  format,
  getDay,
} from 'date-fns'
import type {
  WorkRecord,
  Employee,
  Settings,
  WeeklyHolidayPayResult,
  MonthlyPayroll,
  WeeklyPayrollDetail,
  DayOfWeek,
  WeeklyOverride,
} from '@/types'
import type { WeekStartDay } from './dateUtils'

// Date의 getDay() 결과를 DayOfWeek로 변환
const DAY_INDEX_TO_DAY: DayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

/**
 * 주휴수당 계산
 *
 * 발생 조건:
 * 1. 주 15시간 이상 근무
 * 2. 소정근로일 개근 (hasFullAttendance)
 *
 * 강제 지급 시 조건 무시
 *
 * 계산 공식:
 * - 주 40시간 이상: 주휴수당 = 8시간 × 시급
 * - 주 40시간 미만: 주휴시간 = 주간근무시간 ÷ 5 (최대 8시간)
 */
export function calculateWeeklyHolidayPay(
  weeklyWorkMinutes: number,
  hourlyWage: number,
  hasFullAttendance: boolean,
  forceHolidayPay: boolean = false
): WeeklyHolidayPayResult {
  const weeklyHours = weeklyWorkMinutes / 60

  // 강제 지급이면 조건 체크 스킵
  if (forceHolidayPay) {
    // 근무 시간이 0이면 주휴수당도 0
    if (weeklyWorkMinutes === 0) {
      return { holidayHours: 0, holidayPay: 0 }
    }
    const holidayHours = Math.min(weeklyHours / 5, 8)
    return { holidayHours, holidayPay: Math.round(holidayHours * hourlyWage) }
  }

  // 조건 1: 15시간 미만이면 주휴수당 없음
  if (weeklyHours < 15) {
    return { holidayHours: 0, holidayPay: 0 }
  }

  // 조건 2: 개근이 아니면 주휴수당 없음
  if (!hasFullAttendance) {
    return { holidayHours: 0, holidayPay: 0 }
  }

  // 주휴시간 계산: 주간근무시간 / 5, 최대 8시간
  const holidayHours = Math.min(weeklyHours / 5, 8)
  const holidayPay = Math.round(holidayHours * hourlyWage)

  return { holidayHours, holidayPay }
}

/**
 * 개근 여부 판단
 *
 * @param scheduledDays 소정근로일 (고정 근무 요일)
 * @param weekRecords 해당 주의 실제 근무 기록
 * @param weekStart 주 시작일
 * @param weekEnd 주 종료일
 * @returns 개근 여부
 */
export function isFullAttendance(
  scheduledDays: DayOfWeek[],
  weekRecords: WorkRecord[],
  weekStart: Date,
  weekEnd: Date
): boolean {
  // 소정근로일이 없으면 근무 기록만 있으면 개근으로 처리
  if (!scheduledDays || scheduledDays.length === 0) {
    return weekRecords.length > 0
  }

  // 해당 주의 모든 날짜
  const allDaysInWeek = eachDayOfInterval({ start: weekStart, end: weekEnd })

  // 해당 주에서 소정근로일인 날짜들
  const scheduledDatesInWeek = allDaysInWeek.filter((date) => {
    const dayOfWeek = DAY_INDEX_TO_DAY[getDay(date)]
    return scheduledDays.includes(dayOfWeek)
  })

  // 소정근로일이 없는 주면 개근으로 처리
  if (scheduledDatesInWeek.length === 0) {
    return true
  }

  // 실제 근무한 날짜들
  const workedDates = new Set(weekRecords.map((r) => r.date))

  // 모든 소정근로일에 근무 기록이 있는지 확인
  return scheduledDatesInWeek.every((date) => {
    const dateStr = format(date, 'yyyy-MM-dd')
    return workedDates.has(dateStr)
  })
}

/**
 * 결근일 목록 조회
 */
export function getAbsenceDates(
  scheduledDays: DayOfWeek[],
  weekRecords: WorkRecord[],
  weekStart: Date,
  weekEnd: Date
): string[] {
  if (!scheduledDays || scheduledDays.length === 0) {
    return []
  }

  const allDaysInWeek = eachDayOfInterval({ start: weekStart, end: weekEnd })
  const workedDates = new Set(weekRecords.map((r) => r.date))

  return allDaysInWeek
    .filter((date) => {
      const dayOfWeek = DAY_INDEX_TO_DAY[getDay(date)]
      const dateStr = format(date, 'yyyy-MM-dd')
      // 소정근로일인데 근무 기록이 없으면 결근
      return scheduledDays.includes(dayOfWeek) && !workedDates.has(dateStr)
    })
    .map((date) => format(date, 'yyyy-MM-dd'))
}

/**
 * 해당 월의 주차 정보 추출
 * 각 주의 시작일과 종료일, 그 주에 해당 월에 속하는 날짜들
 */
function getWeeksOfMonth(
  year: number,
  month: number,
  weekStartDay: WeekStartDay
): { start: Date; end: Date; daysInMonth: Date[] }[] {
  const monthStart = startOfMonth(new Date(year, month - 1))
  const monthEnd = endOfMonth(monthStart)
  const weekStartsOn = weekStartDay === 'monday' ? 1 : 0

  const weeks: { start: Date; end: Date; daysInMonth: Date[] }[] = []
  const processedWeeks = new Set<string>()

  // 월의 모든 날짜를 순회하면서 주차 정보 수집
  let currentDate = monthStart
  while (currentDate <= monthEnd) {
    const weekStart = startOfWeek(currentDate, { weekStartsOn })
    const weekEnd = endOfWeek(currentDate, { weekStartsOn })
    const weekKey = format(weekStart, 'yyyy-MM-dd')

    if (!processedWeeks.has(weekKey)) {
      processedWeeks.add(weekKey)

      // 이 주에서 해당 월에 속하는 날짜들만 추출
      const allDaysInWeek = eachDayOfInterval({ start: weekStart, end: weekEnd })
      const daysInMonth = allDaysInWeek.filter((day) =>
        isSameMonth(day, monthStart)
      )

      weeks.push({
        start: weekStart,
        end: weekEnd,
        daysInMonth,
      })
    }

    // 다음 날로 이동
    currentDate = new Date(currentDate.getTime() + 24 * 60 * 60 * 1000)
  }

  return weeks
}

/**
 * 특정 주의 근무 기록 조회
 * 주 전체(월의 범위를 벗어나도)의 근무 기록을 가져옴
 */
function getWeekRecords(
  records: WorkRecord[],
  employeeId: string,
  weekStart: Date,
  weekEnd: Date
): WorkRecord[] {
  const startStr = format(weekStart, 'yyyy-MM-dd')
  const endStr = format(weekEnd, 'yyyy-MM-dd')

  return records.filter((r) => {
    if (r.employeeId !== employeeId) return false
    return r.date >= startStr && r.date <= endStr
  })
}

/**
 * 특정 주의 해당 월 내 근무 기록만 조회 (기본급 계산용)
 */
function getWeekRecordsInMonth(
  records: WorkRecord[],
  employeeId: string,
  daysInMonth: Date[]
): WorkRecord[] {
  const dateStrings = daysInMonth.map((d) => format(d, 'yyyy-MM-dd'))
  return records.filter(
    (r) => r.employeeId === employeeId && dateStrings.includes(r.date)
  )
}

/**
 * 월간 급여 계산
 *
 * 1. 해당 월의 근무기록을 주차별로 그룹화
 * 2. 각 주차별 주휴수당 계산 (15시간 이상 + 개근 시, 또는 강제 지급)
 * 3. 기본급 = 총근무시간 × 시급
 * 4. 총급여 = 기본급 + 주휴수당 합계
 */
export function calculateMonthlyPayroll(
  year: number,
  month: number,
  employee: Employee,
  records: WorkRecord[],
  settings: Settings,
  weeklyOverrides: WeeklyOverride[] = []
): MonthlyPayroll {
  const weeks = getWeeksOfMonth(year, month, settings.weekStartDay)

  let totalWorkMinutesInMonth = 0
  let totalWeeklyHolidayPay = 0
  const weeklyDetails: WeeklyPayrollDetail[] = []

  weeks.forEach((week, index) => {
    const weekStartStr = format(week.start, 'yyyy-MM-dd')

    // 주 전체 근무 기록 (주휴수당 계산용)
    const weekRecords = getWeekRecords(
      records,
      employee.id,
      week.start,
      week.end
    )

    // 해당 월 내의 근무 기록만 (기본급 계산용)
    const weekRecordsInMonth = getWeekRecordsInMonth(
      records,
      employee.id,
      week.daysInMonth
    )

    // 주 전체 근무시간 (주휴수당 계산에 사용)
    const weeklyWorkMinutes = weekRecords.reduce(
      (sum, r) => sum + r.workMinutes,
      0
    )

    // 해당 월 내 근무시간 (기본급 계산에 사용)
    const weeklyWorkMinutesInMonth = weekRecordsInMonth.reduce(
      (sum, r) => sum + r.workMinutes,
      0
    )

    totalWorkMinutesInMonth += weeklyWorkMinutesInMonth

    // 개근 여부 판단
    const hasFullAttendance = isFullAttendance(
      employee.scheduledDays || [],
      weekRecords,
      week.start,
      week.end
    )

    // 강제 지급 여부 확인
    const override = weeklyOverrides.find(
      (o) => o.employeeId === employee.id && o.weekStart === weekStartStr
    )
    const forceHolidayPay = override?.forceHolidayPay ?? false

    // 주휴수당 계산
    let holidayResult: WeeklyHolidayPayResult = { holidayHours: 0, holidayPay: 0 }
    if (settings.enableWeeklyHolidayPay) {
      holidayResult = calculateWeeklyHolidayPay(
        weeklyWorkMinutes,
        employee.hourlyWage,
        hasFullAttendance,
        forceHolidayPay
      )
    }

    // 주휴수당은 해당 월에 근무 기록이 있는 주에만 반영
    // (이전 달 또는 다음 달에만 근무한 주는 제외)
    if (weeklyWorkMinutesInMonth > 0) {
      totalWeeklyHolidayPay += holidayResult.holidayPay
    }

    weeklyDetails.push({
      weekNumber: index + 1,
      weekStart: weekStartStr,
      weekEnd: format(week.end, 'yyyy-MM-dd'),
      workMinutes: weeklyWorkMinutesInMonth,
      workHours: Math.round((weeklyWorkMinutesInMonth / 60) * 100) / 100,
      hasFullAttendance,
      forceHolidayPay,
      holidayHours: weeklyWorkMinutesInMonth > 0 ? holidayResult.holidayHours : 0,
      holidayPay: weeklyWorkMinutesInMonth > 0 ? holidayResult.holidayPay : 0,
    })
  })

  const totalWorkHours = Math.round((totalWorkMinutesInMonth / 60) * 100) / 100
  const basePay = Math.round((totalWorkMinutesInMonth / 60) * employee.hourlyWage)

  return {
    employeeId: employee.id,
    employeeName: employee.name,
    totalWorkMinutes: totalWorkMinutesInMonth,
    totalWorkHours,
    basePay,
    weeklyHolidayPay: totalWeeklyHolidayPay,
    totalPay: basePay + totalWeeklyHolidayPay,
    weeklyDetails,
  }
}

/**
 * 모든 직원의 월간 급여 계산
 */
export function calculateAllEmployeesPayroll(
  year: number,
  month: number,
  employees: Employee[],
  records: WorkRecord[],
  settings: Settings,
  weeklyOverrides: WeeklyOverride[] = []
): MonthlyPayroll[] {
  return employees.map((employee) =>
    calculateMonthlyPayroll(year, month, employee, records, settings, weeklyOverrides)
  )
}

/**
 * 금액 포맷팅
 */
export function formatCurrency(amount: number): string {
  return amount.toLocaleString('ko-KR') + '원'
}
