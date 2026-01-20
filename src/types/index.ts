// 요일 타입
export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

// 요일별 스케줄
export interface DaySchedule {
  enabled: boolean      // 이 요일 근무 여부
  startTime: string     // "09:00"
  endTime: string       // "18:00"
  breakMinutes: number  // 휴게시간
}

// 고정 스케줄
export interface FixedSchedule {
  enabled: boolean      // 고정 스케줄 사용 여부
  weekly: {
    mon?: DaySchedule
    tue?: DaySchedule
    wed?: DaySchedule
    thu?: DaySchedule
    fri?: DaySchedule
    sat?: DaySchedule
    sun?: DaySchedule
  }
}

// 직원 색상
export interface EmployeeColor {
  bg: string    // 배경색 (연한 파스텔톤)
  text: string  // 글자색 (진한색)
}

// 직원
export interface Employee {
  id: string
  name: string
  hourlyWage: number // 기본값: 10320
  scheduledDays: DayOfWeek[] // 소정근로일 (고정 근무 요일)
  fixedSchedule?: FixedSchedule // 고정 스케줄
  color: EmployeeColor // 고유 색상
  order: number // 정렬 순서
  createdAt: string
}

// 근무 기록
export interface WorkRecord {
  id: string
  employeeId: string
  date: string // YYYY-MM-DD
  startTime: string // HH:MM
  endTime: string // HH:MM
  breakMinutes: number // 휴게시간(분)
  workMinutes: number // 실근무시간(분) - 자동계산
  memo?: string
}

// 주휴수당 강제 지급 설정
export interface WeeklyOverride {
  id: string
  employeeId: string
  weekStart: string // YYYY-MM-DD (주 시작일)
  forceHolidayPay: boolean // true면 조건 무시하고 주휴수당 지급
}

// 설정
export interface Settings {
  defaultHourlyWage: number // 10320
  enableWeeklyHolidayPay: boolean // true
  defaultBreakMinutes: number // 0
  weekStartDay: 'monday' | 'sunday' // 'monday'
}

// 주휴수당 계산 결과
export interface WeeklyHolidayPayResult {
  holidayHours: number
  holidayPay: number
}

// 월간 급여 계산 결과
export interface MonthlyPayroll {
  employeeId: string
  employeeName: string
  totalWorkMinutes: number
  totalWorkHours: number
  basePay: number
  weeklyHolidayPay: number
  totalPay: number
  weeklyDetails: WeeklyPayrollDetail[]
}

// 주차별 급여 상세
export interface WeeklyPayrollDetail {
  weekNumber: number
  weekStart: string
  weekEnd: string
  workMinutes: number
  workHours: number
  hasFullAttendance: boolean
  forceHolidayPay: boolean // 강제 지급 여부
  holidayHours: number
  holidayPay: number
}

// 삭제된 스케줄 (자동 생성 제외용)
export interface DeletedSchedule {
  employeeId: string
  date: string // YYYY-MM-DD
}
