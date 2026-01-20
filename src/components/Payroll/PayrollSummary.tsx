import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, AlertCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useEmployeeStore } from '@/stores/employeeStore'
import { useWorkRecordStore } from '@/stores/workRecordStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useWeeklyOverrideStore } from '@/stores/weeklyOverrideStore'
import { calculateAllEmployeesPayroll, formatCurrency } from '@/lib/calculations'
import { cn } from '@/lib/utils'

interface PayrollSummaryProps {
  year: number
  month: number
}

export function PayrollSummary({ year, month }: PayrollSummaryProps) {
  const { employees } = useEmployeeStore()
  const { records } = useWorkRecordStore()
  const settings = useSettingsStore()
  const { overrides, setForceHolidayPay } = useWeeklyOverrideStore()

  const [expandedEmployee, setExpandedEmployee] = useState<string | null>(null)

  const payrolls = useMemo(() => {
    return calculateAllEmployeesPayroll(
      year,
      month,
      employees,
      records,
      {
        defaultHourlyWage: settings.defaultHourlyWage,
        enableWeeklyHolidayPay: settings.enableWeeklyHolidayPay,
        defaultBreakMinutes: settings.defaultBreakMinutes,
        weekStartDay: settings.weekStartDay,
      },
      overrides
    )
  }, [year, month, employees, records, settings, overrides])

  const totalPayroll = payrolls.reduce((sum, p) => sum + p.totalPay, 0)
  const totalBasePay = payrolls.reduce((sum, p) => sum + p.basePay, 0)
  const totalHolidayPay = payrolls.reduce((sum, p) => sum + p.weeklyHolidayPay, 0)

  // 근무 기록이 있는 직원만 필터링
  const activePayrolls = payrolls.filter((p) => p.totalWorkMinutes > 0)

  const toggleExpand = (employeeId: string) => {
    setExpandedEmployee((prev) => (prev === employeeId ? null : employeeId))
  }

  const handleForceHolidayPayToggle = (employeeId: string, weekStart: string, currentValue: boolean) => {
    setForceHolidayPay(employeeId, weekStart, !currentValue)
  }

  if (employees.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            이번 달 급여 요약
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            직원을 먼저 등록해주세요.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {year}년 {month}월 급여 요약
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {activePayrolls.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            이번 달 근무 기록이 없습니다.
          </p>
        ) : (
          <>
            {/* 직원별 급여 */}
            <div className="space-y-3">
              {activePayrolls.map((payroll) => {
                const isExpanded = expandedEmployee === payroll.employeeId
                const hasAbsence = payroll.weeklyDetails.some(
                  (w) => w.workMinutes > 0 && !w.hasFullAttendance && !w.forceHolidayPay
                )

                return (
                  <div
                    key={payroll.employeeId}
                    className="bg-muted/50 rounded-lg overflow-hidden"
                  >
                    {/* 직원 요약 */}
                    <button
                      onClick={() => toggleExpand(payroll.employeeId)}
                      className="w-full p-3 text-left hover:bg-muted/70 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{payroll.employeeName}</span>
                          {hasAbsence && (
                            <AlertCircle className="h-4 w-4 text-red-500" />
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-primary">
                            {formatCurrency(payroll.totalPay)}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <span>기본급 {formatCurrency(payroll.basePay)}</span>
                        {payroll.weeklyHolidayPay > 0 && (
                          <span className="text-green-600">
                            {' '}+ 주휴 {formatCurrency(payroll.weeklyHolidayPay)}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        총 {payroll.totalWorkHours}시간 근무
                      </div>
                    </button>

                    {/* 주차별 상세 */}
                    {isExpanded && (
                      <div className="border-t bg-white p-3 space-y-2">
                        <div className="text-xs font-medium text-muted-foreground mb-2">
                          주차별 상세
                        </div>
                        {payroll.weeklyDetails
                          .filter((w) => w.workMinutes > 0)
                          .map((week) => (
                            <div
                              key={week.weekNumber}
                              className={cn(
                                'p-2 rounded border text-sm',
                                !week.hasFullAttendance && !week.forceHolidayPay
                                  ? 'border-red-200 bg-red-50'
                                  : 'border-gray-200'
                              )}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-medium">
                                  {week.weekNumber}주차
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {week.weekStart.slice(5)} ~ {week.weekEnd.slice(5)}
                                </span>
                              </div>
                              <div className="text-xs text-muted-foreground mb-2">
                                {week.workHours}시간 근무
                                {week.holidayPay > 0 && (
                                  <span className="text-green-600">
                                    {' '}/ 주휴 {formatCurrency(week.holidayPay)}
                                  </span>
                                )}
                              </div>

                              {/* 상태 표시 */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 text-xs">
                                  {!week.hasFullAttendance && (
                                    <span className="text-red-600 flex items-center gap-1">
                                      <AlertCircle className="h-3 w-3" />
                                      결근
                                    </span>
                                  )}
                                  {week.workHours < 15 && (
                                    <span className="text-orange-600">
                                      15시간 미만
                                    </span>
                                  )}
                                  {week.hasFullAttendance && week.workHours >= 15 && (
                                    <span className="text-green-600">정상</span>
                                  )}
                                </div>

                                {/* 강제 지급 체크박스 */}
                                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={week.forceHolidayPay}
                                    onChange={() =>
                                      handleForceHolidayPayToggle(
                                        payroll.employeeId,
                                        week.weekStart,
                                        week.forceHolidayPay
                                      )
                                    }
                                    className="rounded border-gray-300"
                                  />
                                  <span className="text-muted-foreground">
                                    강제 지급
                                  </span>
                                </label>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* 합계 */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-muted-foreground">기본급 합계</span>
                <span>{formatCurrency(totalBasePay)}</span>
              </div>
              {totalHolidayPay > 0 && (
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-muted-foreground">주휴수당 합계</span>
                  <span className="text-green-600">
                    {formatCurrency(totalHolidayPay)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between mt-2 pt-2 border-t">
                <span className="font-medium">총 지급액</span>
                <span className="text-xl font-bold text-primary">
                  {formatCurrency(totalPayroll)}
                </span>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
