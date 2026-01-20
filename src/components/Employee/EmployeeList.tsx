import { useState } from 'react'
import { Plus, Pencil, Trash2, User, ChevronUp, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useEmployeeStore } from '@/stores/employeeStore'
import { useWorkRecordStore } from '@/stores/workRecordStore'
import { EmployeeForm } from './EmployeeForm'
import type { Employee } from '@/types'
import { minutesToHoursString } from '@/lib/dateUtils'

export function EmployeeList() {
  const { employees, deleteEmployee, reorderEmployees } = useEmployeeStore()
  const { records } = useWorkRecordStore()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null)

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee)
    setIsFormOpen(true)
  }

  const handleDelete = (id: string) => {
    const hasRecords = records.some((r) => r.employeeId === id)
    if (hasRecords) {
      if (!confirm('이 직원의 근무 기록이 있습니다. 정말 삭제하시겠습니까?')) {
        return
      }
    } else {
      if (!confirm('이 직원을 삭제하시겠습니까?')) {
        return
      }
    }
    deleteEmployee(id)
  }

  const handleFormClose = () => {
    setIsFormOpen(false)
    setEditingEmployee(null)
  }

  // 직원별 이번 달 근무시간 계산
  const getMonthlyWorkMinutes = (employeeId: string) => {
    const now = new Date()
    const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    return records
      .filter((r) => r.employeeId === employeeId && r.date.startsWith(monthStr))
      .reduce((sum, r) => sum + r.workMinutes, 0)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">직원 관리</h2>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />
          직원 추가
        </Button>
      </div>

      {employees.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            등록된 직원이 없습니다. 직원을 추가해주세요.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {employees.map((employee, index) => {
            const monthlyMinutes = getMonthlyWorkMinutes(employee.id)
            return (
              <Card key={employee.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      {/* 순서 변경 버튼 */}
                      <div className="flex flex-col gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 p-0"
                          onClick={() => index > 0 && reorderEmployees(index, index - 1)}
                          disabled={index === 0}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 p-0"
                          onClick={() => index < employees.length - 1 && reorderEmployees(index, index + 1)}
                          disabled={index === employees.length - 1}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </div>
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: employee.color?.bg || '#E5E7EB' }}
                      >
                        <User className="h-5 w-5" style={{ color: employee.color?.text || '#374151' }} />
                      </div>
                      <div>
                        <CardTitle className="text-base">{employee.name}</CardTitle>
                        <p className="text-sm text-muted-foreground">
                          시급 {employee.hourlyWage.toLocaleString()}원
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleEdit(employee)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(employee.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-sm">
                    <span className="text-muted-foreground">이번 달 근무: </span>
                    <span className="font-medium">
                      {minutesToHoursString(monthlyMinutes)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <EmployeeForm
        open={isFormOpen}
        onOpenChange={handleFormClose}
        employee={editingEmployee}
      />
    </div>
  )
}
