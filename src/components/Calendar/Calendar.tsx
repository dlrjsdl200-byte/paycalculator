import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSettingsStore } from '@/stores/settingsStore'
import { useWorkRecordStore } from '@/stores/workRecordStore'
import { useEmployeeStore } from '@/stores/employeeStore'
import {
  getCalendarDays,
  formatDate,
  getNextMonth,
  getPrevMonth,
  isCurrentMonth,
  isToday,
  getWeekdayHeaders,
} from '@/lib/dateUtils'
import { cn } from '@/lib/utils'

interface CalendarProps {
  year: number
  month: number
  onMonthChange: (year: number, month: number) => void
  onDateClick: (date: string) => void
}

export function Calendar({ year, month, onMonthChange, onDateClick }: CalendarProps) {
  const { weekStartDay } = useSettingsStore()
  const { records } = useWorkRecordStore()
  const { employees } = useEmployeeStore()

  const days = getCalendarDays(year, month, weekStartDay)
  const weekdayHeaders = getWeekdayHeaders(weekStartDay)

  const handlePrevMonth = () => {
    const prev = getPrevMonth(year, month)
    onMonthChange(prev.year, prev.month)
  }

  const handleNextMonth = () => {
    const next = getNextMonth(year, month)
    onMonthChange(next.year, next.month)
  }

  // 시간을 간결한 형식으로 변환 (예: 09:00 → 9, 09:30 → 9.5)
  const formatTimeCompact = (time: string): string => {
    const [hours, minutes] = time.split(':').map(Number)
    if (minutes === 30) {
      return `${hours}.5`
    }
    return `${hours}`
  }

  // 특정 날짜의 직원별 근무 기록 (이름+시간 반환)
  const getDateEmployeeRecords = (date: Date) => {
    const dateStr = formatDate(date)
    const dayRecords = records.filter((r) => r.date === dateStr)

    if (dayRecords.length === 0) return null

    // 직원별로 그룹화하고 시간 정보 포함
    const employeeRecordsMap = new Map<string, { startTime: string; endTime: string }>()
    dayRecords.forEach((record) => {
      // 같은 직원의 여러 기록이 있으면 첫 번째 것만 사용
      if (!employeeRecordsMap.has(record.employeeId)) {
        employeeRecordsMap.set(record.employeeId, {
          startTime: record.startTime,
          endTime: record.endTime,
        })
      }
    })

    // 직원 정보와 함께 배열로 변환
    const result = Array.from(employeeRecordsMap.entries()).map(([employeeId, times]) => {
      const employee = employees.find((e) => e.id === employeeId)
      const startCompact = formatTimeCompact(times.startTime)
      const endCompact = formatTimeCompact(times.endTime)
      // 이름은 최대 2글자로 제한
      const shortName = (employee?.name || '?').slice(0, 2)
      return {
        employeeId,
        name: employee?.name || '알 수 없음',
        displayText: `${shortName}${startCompact}-${endCompact}`,
        color: employee?.color || { bg: '#E5E7EB', text: '#374151' }, // 기본 회색
        startTime: times.startTime,
        endTime: times.endTime,
      }
    })

    // 시작시간 오름차순 → 종료시간 오름차순 정렬
    result.sort((a, b) => {
      if (a.startTime !== b.startTime) {
        return a.startTime.localeCompare(b.startTime)
      }
      return a.endTime.localeCompare(b.endTime)
    })

    return result
  }

  return (
    <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-2 sm:p-4 border-b">
        <Button variant="ghost" size="icon" onClick={handlePrevMonth}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-base sm:text-lg font-semibold">
          {year}년 {month}월
        </h2>
        <Button variant="ghost" size="icon" onClick={handleNextMonth}>
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 border-b">
        {weekdayHeaders.map((day, index) => (
          <div
            key={day}
            className={cn(
              'py-1 sm:py-2 text-center text-xs sm:text-sm font-medium',
              index === (weekStartDay === 'monday' ? 5 : 6) && 'text-blue-500',
              index === (weekStartDay === 'monday' ? 6 : 0) && 'text-red-500'
            )}
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7">
        {days.map((date, index) => {
          const dateStr = formatDate(date)
          const employeeRecords = getDateEmployeeRecords(date)
          const inCurrentMonth = isCurrentMonth(date, year, month)
          const isTodayDate = isToday(date)
          const dayOfWeek = date.getDay() // 0: 일요일, 6: 토요일

          return (
            <button
              key={index}
              onClick={() => onDateClick(dateStr)}
              className={cn(
                'min-h-[60px] sm:min-h-[70px] p-0.5 sm:p-1 border-b border-r text-left transition-colors hover:bg-muted/50',
                !inCurrentMonth && 'bg-muted/30 text-muted-foreground',
                index % 7 === 0 && 'border-l'
              )}
            >
              <div className="flex flex-col">
                <span
                  className={cn(
                    'inline-flex items-center justify-center w-5 h-5 text-[10px] sm:w-7 sm:h-7 sm:text-sm rounded-full',
                    isTodayDate && 'bg-primary text-primary-foreground font-bold',
                    !isTodayDate && dayOfWeek === 6 && 'text-blue-500',
                    !isTodayDate && dayOfWeek === 0 && 'text-red-500'
                  )}
                >
                  {date.getDate()}
                </span>
                {employeeRecords && inCurrentMonth && (
                  <div className="space-y-px">
                    {employeeRecords.map((emp) => (
                      <div
                        key={emp.employeeId}
                        className="text-[8px] sm:text-[10px] rounded-sm leading-none"
                        style={{
                          backgroundColor: emp.color.bg,
                          color: emp.color.text,
                        }}
                      >
                        {emp.displayText}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
