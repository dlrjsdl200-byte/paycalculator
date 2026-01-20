import { useState, useEffect } from 'react'
import { Trash2, Pencil, Plus, X, Check } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TimeSelect } from '@/components/ui/time-select'
import { useEmployeeStore } from '@/stores/employeeStore'
import { useWorkRecordStore } from '@/stores/workRecordStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useDeletedScheduleStore } from '@/stores/deletedScheduleStore'
import { calculateWorkMinutes, minutesToHoursString, formatDate } from '@/lib/dateUtils'
import type { WorkRecord } from '@/types'

interface WorkRecordModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedDate: string
}

export function WorkRecordModal({
  open,
  onOpenChange,
  selectedDate,
}: WorkRecordModalProps) {
  const { employees } = useEmployeeStore()
  const { addRecord, updateRecord, deleteRecord, getRecordsByDate } = useWorkRecordStore()
  const { defaultBreakMinutes } = useSettingsStore()
  const { addDeletedSchedule, removeDeletedSchedule } = useDeletedScheduleStore()

  // 추가 폼 상태
  const [showAddForm, setShowAddForm] = useState(false)
  const [employeeId, setEmployeeId] = useState('')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('18:00')
  const [breakMinutes, setBreakMinutes] = useState(defaultBreakMinutes)
  const [memo, setMemo] = useState('')

  // 수정 모드 상태
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editStartTime, setEditStartTime] = useState('09:00')
  const [editEndTime, setEditEndTime] = useState('18:00')
  const [editBreakMinutes, setEditBreakMinutes] = useState(0)

  const dateRecords = getRecordsByDate(selectedDate)

  // 모달 열릴 때 초기화
  useEffect(() => {
    if (open) {
      setShowAddForm(dateRecords.length === 0)
      setEmployeeId(employees.length > 0 ? employees[0].id : '')
      setStartTime('09:00')
      setEndTime('18:00')
      setBreakMinutes(defaultBreakMinutes)
      setMemo('')
      setEditingId(null)
    }
  }, [open, employees, defaultBreakMinutes])

  const workMinutes = calculateWorkMinutes(startTime, endTime, breakMinutes)
  const editWorkMinutes = calculateWorkMinutes(editStartTime, editEndTime, editBreakMinutes)

  const handleDelete = (id: string, employeeIdToDelete: string) => {
    if (confirm('이 근무 기록을 삭제하시겠습니까?')) {
      addDeletedSchedule(employeeIdToDelete, selectedDate)
      deleteRecord(id)
    }
  }

  const handleAddRecord = () => {
    if (!employeeId) return

    removeDeletedSchedule(employeeId, selectedDate)

    addRecord({
      employeeId,
      date: selectedDate,
      startTime,
      endTime,
      breakMinutes,
      workMinutes,
      memo: memo || undefined,
    })

    // 폼 초기화 및 닫기
    setStartTime('09:00')
    setEndTime('18:00')
    setBreakMinutes(defaultBreakMinutes)
    setMemo('')
    setShowAddForm(false)
  }

  const handleStartEdit = (record: WorkRecord) => {
    setEditingId(record.id)
    setEditStartTime(record.startTime)
    setEditEndTime(record.endTime)
    setEditBreakMinutes(record.breakMinutes)
  }

  const handleCancelEdit = () => {
    setEditingId(null)
  }

  const handleSaveEdit = (record: WorkRecord) => {
    updateRecord(record.id, {
      startTime: editStartTime,
      endTime: editEndTime,
      breakMinutes: editBreakMinutes,
      workMinutes: editWorkMinutes,
    })
    setEditingId(null)
  }

  const getEmployeeName = (id: string) => {
    return employees.find((e) => e.id === id)?.name || '알 수 없음'
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] flex flex-col p-0 gap-0">
        {/* 상단 고정: 헤더 */}
        <DialogHeader className="px-4 py-3 border-b flex-shrink-0">
          <DialogTitle>
            {formatDate(selectedDate, 'M월 d일 (EEE)')} 근무 기록
          </DialogTitle>
        </DialogHeader>

        {/* 상단 고정: 근무 추가 버튼/폼 */}
        <div className="px-4 py-3 border-b flex-shrink-0">
          {employees.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center">
              먼저 직원을 등록해주세요.
            </p>
          ) : showAddForm ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">근무 추가</h4>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => setShowAddForm(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div>
                <Label className="text-xs">직원</Label>
                <Select value={employeeId} onValueChange={setEmployeeId}>
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="직원 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">시작</Label>
                  <TimeSelect value={startTime} onChange={setStartTime} />
                </div>
                <div>
                  <Label className="text-xs">종료</Label>
                  <TimeSelect value={endTime} onChange={setEndTime} />
                </div>
              </div>

              <div>
                <Label className="text-xs">휴게시간 (분)</Label>
                <Input
                  type="number"
                  min={0}
                  value={breakMinutes}
                  onChange={(e) => setBreakMinutes(Number(e.target.value))}
                  className="h-8"
                />
              </div>

              <div className="text-xs text-muted-foreground">
                실 근무시간: <span className="text-primary font-medium">{minutesToHoursString(workMinutes)}</span>
              </div>

              <div>
                <Label className="text-xs">메모 (선택)</Label>
                <Textarea
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="메모를 입력하세요"
                  rows={2}
                  className="text-sm"
                />
              </div>

              <Button onClick={handleAddRecord} className="w-full">
                추가
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setShowAddForm(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              근무 추가
            </Button>
          )}
        </div>

        {/* 스크롤 영역: 근무 기록 목록 */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          <div className="space-y-2">
            {dateRecords.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                등록된 근무 기록이 없습니다.
              </p>
            ) : (
              dateRecords.map((record) => (
                <div
                  key={record.id}
                  className="border rounded-lg p-3 bg-white"
                >
                  {editingId === record.id ? (
                    // 수정 모드
                    <div className="space-y-3">
                      <div className="font-medium text-sm">{getEmployeeName(record.employeeId)}</div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label className="text-xs">시작</Label>
                          <TimeSelect
                            value={editStartTime}
                            onChange={setEditStartTime}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">종료</Label>
                          <TimeSelect
                            value={editEndTime}
                            onChange={setEditEndTime}
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs">휴게시간 (분)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={editBreakMinutes}
                          onChange={(e) => setEditBreakMinutes(Number(e.target.value))}
                          className="h-8"
                        />
                      </div>
                      <div className="text-xs text-muted-foreground">
                        실 근무시간: <span className="text-primary font-medium">{minutesToHoursString(editWorkMinutes)}</span>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCancelEdit}
                        >
                          <X className="h-4 w-4 mr-1" />
                          취소
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSaveEdit(record)}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          저장
                        </Button>
                      </div>
                    </div>
                  ) : (
                    // 보기 모드
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-medium">{getEmployeeName(record.employeeId)}</span>
                        <span className="text-muted-foreground ml-2 text-sm">
                          {record.startTime}~{record.endTime}
                        </span>
                        <span className="text-primary ml-2 text-sm">
                          ({minutesToHoursString(record.workMinutes)})
                        </span>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2"
                          onClick={() => handleStartEdit(record)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(record.id, record.employeeId)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
