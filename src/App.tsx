import { useState } from 'react'
import { Store, Users, Settings, CalendarPlus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/Calendar'
import { WorkRecordModal } from '@/components/WorkRecord'
import { EmployeeList } from '@/components/Employee'
import { SettingsPanel } from '@/components/Settings'
import { PayrollSummary } from '@/components/Payroll'
import { UpdatePrompt } from '@/components/UpdatePrompt'
import { useEmployeeStore } from '@/stores/employeeStore'
import { useWorkRecordStore } from '@/stores/workRecordStore'
import { useDeletedScheduleStore } from '@/stores/deletedScheduleStore'
import { generateMonthlySchedule, countEmployeesWithSchedule } from '@/lib/scheduleGenerator'

type View = 'home' | 'employees' | 'settings'

function App() {
  const [currentView, setCurrentView] = useState<View>('home')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [isWorkRecordModalOpen, setIsWorkRecordModalOpen] = useState(false)

  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth() + 1)

  const { employees } = useEmployeeStore()
  const { records, addRecord } = useWorkRecordStore()
  const { deletedSchedules } = useDeletedScheduleStore()

  const handleDateClick = (date: string) => {
    setSelectedDate(date)
    setIsWorkRecordModalOpen(true)
  }

  const handleMonthChange = (year: number, month: number) => {
    setViewYear(year)
    setViewMonth(month)
  }

  const handleGenerateSchedule = () => {
    const employeesWithSchedule = countEmployeesWithSchedule(employees)

    if (employeesWithSchedule === 0) {
      alert('고정 스케줄이 설정된 직원이 없습니다.\n직원관리에서 고정 스케줄을 설정해주세요.')
      return
    }

    const result = generateMonthlySchedule(viewYear, viewMonth, employees, records, deletedSchedules)

    if (result.created === 0) {
      const skipMsg = []
      if (result.skippedExisting > 0) skipMsg.push(`기존 기록: ${result.skippedExisting}건`)
      if (result.skippedDeleted > 0) skipMsg.push(`삭제된 기록: ${result.skippedDeleted}건`)
      alert(`생성할 새로운 스케줄이 없습니다.\n(건너뜀: ${skipMsg.join(', ')})`)
      return
    }

    // 확인 후 생성
    const skipInfo = []
    if (result.skippedExisting > 0) skipInfo.push(`기존 기록: ${result.skippedExisting}건`)
    if (result.skippedDeleted > 0) skipInfo.push(`삭제된 기록: ${result.skippedDeleted}건`)

    const confirmMsg = `${viewYear}년 ${viewMonth}월 스케줄을 생성합니다.\n\n` +
      `- 생성: ${result.created}건\n` +
      (skipInfo.length > 0 ? `- 건너뜀: ${skipInfo.join(', ')}\n\n` : '\n') +
      `진행하시겠습니까?`

    if (!confirm(confirmMsg)) return

    // 근무 기록 추가
    result.records.forEach((record) => {
      addRecord(record)
    })

    alert(`${result.created}건의 근무 기록이 생성되었습니다.`)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <button
            type="button"
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => setCurrentView('home')}
          >
            <Store className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">알바 급여 계산기</h1>
          </button>
          <nav className="flex gap-1 sm:gap-2">
            <Button
              variant={currentView === 'home' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setCurrentView('home')}
            >
              홈
            </Button>
            <Button
              variant={currentView === 'employees' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setCurrentView('employees')}
            >
              <Users className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">직원관리</span>
            </Button>
            <Button
              variant={currentView === 'settings' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setCurrentView('settings')}
            >
              <Settings className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">설정</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => location.reload()}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-1 sm:px-4 py-4 sm:py-6">
        {currentView === 'home' && (
          <div className="space-y-3 sm:space-y-4">
            {/* 스케줄 생성 버튼 */}
            <div className="flex justify-end px-1">
              <Button
                variant="outline"
                onClick={handleGenerateSchedule}
                className="gap-2"
              >
                <CalendarPlus className="h-4 w-4" />
                {viewMonth}월 스케줄 생성
              </Button>
            </div>

            <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <Calendar
                  year={viewYear}
                  month={viewMonth}
                  onMonthChange={handleMonthChange}
                  onDateClick={handleDateClick}
                />
              </div>
              <div>
                <PayrollSummary year={viewYear} month={viewMonth} />
              </div>
            </div>
          </div>
        )}

        {currentView === 'employees' && <EmployeeList />}

        {currentView === 'settings' && <SettingsPanel />}
      </main>

      {/* Work Record Modal */}
      {selectedDate && (
        <WorkRecordModal
          open={isWorkRecordModalOpen}
          onOpenChange={setIsWorkRecordModalOpen}
          selectedDate={selectedDate}
        />
      )}

      {/* PWA Update Prompt */}
      <UpdatePrompt />
    </div>
  )
}

export default App
