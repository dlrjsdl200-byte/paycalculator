import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { TimeSelect } from '@/components/ui/time-select'
import { useEmployeeStore } from '@/stores/employeeStore'
import { useSettingsStore } from '@/stores/settingsStore'
import type { Employee, DayOfWeek, FixedSchedule, DaySchedule } from '@/types'
import { cn } from '@/lib/utils'

interface EmployeeFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  employee: Employee | null
}

const DAYS_OF_WEEK: { value: DayOfWeek; label: string }[] = [
  { value: 'mon', label: '월' },
  { value: 'tue', label: '화' },
  { value: 'wed', label: '수' },
  { value: 'thu', label: '목' },
  { value: 'fri', label: '금' },
  { value: 'sat', label: '토' },
  { value: 'sun', label: '일' },
]

const DEFAULT_DAY_SCHEDULE: DaySchedule = {
  enabled: false,
  startTime: '09:00',
  endTime: '18:00',
  breakMinutes: 0,
}

const createDefaultWeeklySchedule = (): FixedSchedule['weekly'] => ({
  mon: { ...DEFAULT_DAY_SCHEDULE },
  tue: { ...DEFAULT_DAY_SCHEDULE },
  wed: { ...DEFAULT_DAY_SCHEDULE },
  thu: { ...DEFAULT_DAY_SCHEDULE },
  fri: { ...DEFAULT_DAY_SCHEDULE },
  sat: { ...DEFAULT_DAY_SCHEDULE, startTime: '10:00', endTime: '16:00' },
  sun: { ...DEFAULT_DAY_SCHEDULE },
})

export function EmployeeForm({ open, onOpenChange, employee }: EmployeeFormProps) {
  const { addEmployee, updateEmployee } = useEmployeeStore()
  const { defaultHourlyWage, defaultBreakMinutes } = useSettingsStore()

  const [name, setName] = useState('')
  const [hourlyWage, setHourlyWage] = useState(defaultHourlyWage)

  // 고정 스케줄
  const [fixedScheduleEnabled, setFixedScheduleEnabled] = useState(false)
  const [weeklySchedule, setWeeklySchedule] = useState<FixedSchedule['weekly']>(createDefaultWeeklySchedule())

  const isEditing = !!employee

  useEffect(() => {
    if (open) {
      if (employee) {
        setName(employee.name)
        setHourlyWage(employee.hourlyWage)

        // 고정 스케줄 로드
        if (employee.fixedSchedule) {
          setFixedScheduleEnabled(employee.fixedSchedule.enabled)
          setWeeklySchedule({
            ...createDefaultWeeklySchedule(),
            ...employee.fixedSchedule.weekly,
          })
        } else {
          setFixedScheduleEnabled(false)
          // 기존 scheduledDays를 고정 스케줄로 변환
          const weekly = createDefaultWeeklySchedule()
          employee.scheduledDays?.forEach((day) => {
            if (weekly[day]) {
              weekly[day] = { ...weekly[day]!, enabled: true }
            }
          })
          setWeeklySchedule(weekly)
        }
      } else {
        setName('')
        setHourlyWage(defaultHourlyWage)
        setFixedScheduleEnabled(false)
        setWeeklySchedule(createDefaultWeeklySchedule())
      }
    }
  }, [open, employee, defaultHourlyWage, defaultBreakMinutes])

  const toggleDayEnabled = (day: DayOfWeek) => {
    setWeeklySchedule((prev) => ({
      ...prev,
      [day]: {
        ...prev[day]!,
        enabled: !prev[day]?.enabled,
      },
    }))
  }

  const updateDaySchedule = (day: DayOfWeek, field: keyof DaySchedule, value: string | number | boolean) => {
    setWeeklySchedule((prev) => ({
      ...prev,
      [day]: {
        ...prev[day]!,
        [field]: value,
      },
    }))
  }

  // scheduledDays 계산 (고정 스케줄에서 enabled된 요일들)
  const getScheduledDays = (): DayOfWeek[] => {
    if (!fixedScheduleEnabled) return []
    return DAYS_OF_WEEK
      .filter(({ value }) => weeklySchedule[value]?.enabled)
      .map(({ value }) => value)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) return

    const scheduledDays = getScheduledDays()
    const fixedSchedule: FixedSchedule | undefined = fixedScheduleEnabled
      ? {
          enabled: true,
          weekly: weeklySchedule,
        }
      : undefined

    if (isEditing && employee) {
      updateEmployee(employee.id, {
        name: name.trim(),
        hourlyWage,
        scheduledDays,
        fixedSchedule,
      })
    } else {
      addEmployee({
        name: name.trim(),
        hourlyWage,
        scheduledDays,
        fixedSchedule,
      })
    }

    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-32px)] max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? '직원 수정' : '직원 추가'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>이름 *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="직원 이름"
              required
            />
          </div>

          <div className="space-y-2">
            <Label>시급 (원) *</Label>
            <Input
              type="number"
              min={0}
              value={hourlyWage}
              onChange={(e) => setHourlyWage(Number(e.target.value))}
              onFocus={(e) => {
                const input = e.target
                setTimeout(() => {
                  input.setSelectionRange(input.value.length, input.value.length)
                }, 0)
              }}
              required
            />
            <p className="text-xs text-muted-foreground">
              2026년 최저시급: 10,320원
            </p>
          </div>

          {/* 고정 스케줄 */}
          <div className="space-y-3 border rounded-lg p-3">
            <div className="flex items-center justify-between">
              <div>
                <Label>고정 스케줄</Label>
                <p className="text-xs text-muted-foreground">
                  요일별 근무 시간을 미리 설정합니다
                </p>
              </div>
              <Switch
                checked={fixedScheduleEnabled}
                onChange={(e) => setFixedScheduleEnabled(e.target.checked)}
              />
            </div>

            {fixedScheduleEnabled && (
              <div className="space-y-2 mt-3">
                {/* 모바일: 카드 레이아웃 */}
                <div className="sm:hidden space-y-2">
                  {DAYS_OF_WEEK.map(({ value, label }) => {
                    const schedule = weeklySchedule[value]
                    const isEnabled = schedule?.enabled ?? false

                    return (
                      <div
                        key={value}
                        className={cn(
                          'p-3 rounded-lg border',
                          isEnabled ? 'bg-primary/5 border-primary/20' : 'bg-muted/30 border-transparent'
                        )}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <button
                            type="button"
                            onClick={() => toggleDayEnabled(value)}
                            className={cn(
                              'w-10 h-10 rounded-lg text-sm font-medium transition-colors',
                              isEnabled
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted hover:bg-muted/80'
                            )}
                          >
                            {label}
                          </button>
                          {isEnabled && (
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <span className="shrink-0">휴게</span>
                              <Input
                                type="number"
                                min={0}
                                max={480}
                                value={schedule?.breakMinutes ?? 0}
                                onChange={(e) => updateDaySchedule(value, 'breakMinutes', Number(e.target.value))}
                                className="h-8 text-sm w-12"
                              />
                              <span className="shrink-0">분</span>
                            </div>
                          )}
                        </div>
                        {isEnabled && (
                          <div className="flex items-center gap-2">
                            <div className="flex-1">
                              <div className="text-xs text-muted-foreground mb-1">시작</div>
                              <TimeSelect
                                value={schedule?.startTime ?? '09:00'}
                                onChange={(v) => updateDaySchedule(value, 'startTime', v)}
                              />
                            </div>
                            <div className="flex-1">
                              <div className="text-xs text-muted-foreground mb-1">종료</div>
                              <TimeSelect
                                value={schedule?.endTime ?? '18:00'}
                                onChange={(v) => updateDaySchedule(value, 'endTime', v)}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* 데스크톱: 테이블 레이아웃 */}
                <div className="hidden sm:block space-y-2">
                  <div className="grid grid-cols-[40px_1fr_1fr_60px] gap-2 text-xs font-medium text-muted-foreground px-1">
                    <span>요일</span>
                    <span>시작</span>
                    <span>종료</span>
                    <span>휴게</span>
                  </div>
                  {DAYS_OF_WEEK.map(({ value, label }) => {
                    const schedule = weeklySchedule[value]
                    const isEnabled = schedule?.enabled ?? false

                    return (
                      <div
                        key={value}
                        className={cn(
                          'grid grid-cols-[40px_1fr_1fr_60px] gap-2 items-center p-1 rounded',
                          isEnabled ? 'bg-primary/5' : 'bg-muted/30'
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => toggleDayEnabled(value)}
                          className={cn(
                            'w-8 h-8 rounded text-sm font-medium transition-colors',
                            isEnabled
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted hover:bg-muted/80'
                          )}
                        >
                          {label}
                        </button>
                        <TimeSelect
                          value={schedule?.startTime ?? '09:00'}
                          onChange={(v) => updateDaySchedule(value, 'startTime', v)}
                          disabled={!isEnabled}
                          compact
                        />
                        <TimeSelect
                          value={schedule?.endTime ?? '18:00'}
                          onChange={(v) => updateDaySchedule(value, 'endTime', v)}
                          disabled={!isEnabled}
                          compact
                        />
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            min={0}
                            max={480}
                            value={schedule?.breakMinutes ?? 0}
                            onChange={(e) => updateDaySchedule(value, 'breakMinutes', Number(e.target.value))}
                            disabled={!isEnabled}
                            className="h-8 text-sm w-11"
                          />
                          <span className="text-xs text-muted-foreground shrink-0">분</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  선택한 요일에 근무하지 않으면 결근 처리됩니다
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit">{isEditing ? '수정' : '추가'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
