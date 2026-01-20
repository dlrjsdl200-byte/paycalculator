import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  parseISO,
  getWeek,
} from 'date-fns'
import { ko } from 'date-fns/locale'

export type WeekStartDay = 'monday' | 'sunday'

// 월간 캘린더 날짜 배열 생성
export function getCalendarDays(
  year: number,
  month: number,
  weekStartDay: WeekStartDay = 'monday'
): Date[] {
  const monthStart = startOfMonth(new Date(year, month - 1))
  const monthEnd = endOfMonth(monthStart)

  const calendarStart = startOfWeek(monthStart, {
    weekStartsOn: weekStartDay === 'monday' ? 1 : 0,
  })
  const calendarEnd = endOfWeek(monthEnd, {
    weekStartsOn: weekStartDay === 'monday' ? 1 : 0,
  })

  return eachDayOfInterval({ start: calendarStart, end: calendarEnd })
}

// 날짜 포맷
export function formatDate(date: Date | string, formatStr: string = 'yyyy-MM-dd'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, formatStr, { locale: ko })
}

// 월 이동
export function getNextMonth(year: number, month: number): { year: number; month: number } {
  const date = addMonths(new Date(year, month - 1), 1)
  return { year: date.getFullYear(), month: date.getMonth() + 1 }
}

export function getPrevMonth(year: number, month: number): { year: number; month: number } {
  const date = subMonths(new Date(year, month - 1), 1)
  return { year: date.getFullYear(), month: date.getMonth() + 1 }
}

// 같은 월인지 확인
export function isCurrentMonth(date: Date, year: number, month: number): boolean {
  return isSameMonth(date, new Date(year, month - 1))
}

// 오늘인지 확인
export function isToday(date: Date): boolean {
  return isSameDay(date, new Date())
}

// 주차 계산 (월요일 시작 기준)
export function getWeekNumber(date: Date | string, weekStartDay: WeekStartDay = 'monday'): number {
  const d = typeof date === 'string' ? parseISO(date) : date
  return getWeek(d, { weekStartsOn: weekStartDay === 'monday' ? 1 : 0 })
}

// 해당 월의 주차별 날짜 범위 구하기
export function getWeeksInMonth(
  year: number,
  month: number,
  weekStartDay: WeekStartDay = 'monday'
): { weekNumber: number; start: Date; end: Date; days: Date[] }[] {
  const monthStart = startOfMonth(new Date(year, month - 1))
  const monthEnd = endOfMonth(monthStart)

  const weeks: { weekNumber: number; start: Date; end: Date; days: Date[] }[] = []
  let currentDate = startOfWeek(monthStart, {
    weekStartsOn: weekStartDay === 'monday' ? 1 : 0,
  })

  let weekNum = 1
  while (currentDate <= monthEnd) {
    const weekEnd = endOfWeek(currentDate, {
      weekStartsOn: weekStartDay === 'monday' ? 1 : 0,
    })

    const days = eachDayOfInterval({ start: currentDate, end: weekEnd }).filter(
      (day) => isSameMonth(day, monthStart)
    )

    if (days.length > 0) {
      weeks.push({
        weekNumber: weekNum,
        start: days[0],
        end: days[days.length - 1],
        days,
      })
      weekNum++
    }

    currentDate = new Date(weekEnd.getTime() + 24 * 60 * 60 * 1000)
  }

  return weeks
}

// 시간 문자열을 분으로 변환 (HH:MM -> minutes from midnight)
export function timeToMinutes(time: string): number {
  const parts = time.split(':')
  if (parts.length !== 2) {
    return 0
  }
  const [hours, minutes] = parts.map(Number)
  if (isNaN(hours) || isNaN(minutes)) {
    return 0
  }
  return hours * 60 + minutes
}

// 실근무시간 계산 (분 단위)
export function calculateWorkMinutes(
  startTime: string,
  endTime: string,
  breakMinutes: number
): number {
  let startMinutes = timeToMinutes(startTime)
  let endMinutes = timeToMinutes(endTime)

  // 자정 넘김 처리
  if (endMinutes <= startMinutes) {
    endMinutes += 24 * 60
  }

  const totalMinutes = endMinutes - startMinutes - breakMinutes
  return Math.max(0, totalMinutes)
}

// 분을 시간 문자열로 변환 (예: 480 -> "8시간")
export function minutesToHoursString(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (mins === 0) {
    return `${hours}시간`
  }
  return `${hours}시간 ${mins}분`
}

// 분을 소수점 시간으로 변환 (예: 90 -> 1.5)
export function minutesToDecimalHours(minutes: number): number {
  return Math.round((minutes / 60) * 100) / 100
}

// 요일 헤더
export function getWeekdayHeaders(weekStartDay: WeekStartDay = 'monday'): string[] {
  if (weekStartDay === 'monday') {
    return ['월', '화', '수', '목', '금', '토', '일']
  }
  return ['일', '월', '화', '수', '목', '금', '토']
}
