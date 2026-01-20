import { useState, useRef } from 'react'
import { Download, Upload } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useSettingsStore } from '@/stores/settingsStore'
import { useEmployeeStore } from '@/stores/employeeStore'
import { useWorkRecordStore } from '@/stores/workRecordStore'
import { useWeeklyOverrideStore } from '@/stores/weeklyOverrideStore'
import { clearStorage } from '@/lib/storage'
import { exportBackup, readBackupFile, validateBackupData } from '@/lib/backup'

export function SettingsPanel() {
  const {
    defaultHourlyWage,
    enableWeeklyHolidayPay,
    defaultBreakMinutes,
    weekStartDay,
    updateSettings,
    resetSettings,
  } = useSettingsStore()

  const { employees, setEmployees } = useEmployeeStore()
  const { records, setRecords } = useWorkRecordStore()
  const { overrides, setOverrides } = useWeeklyOverrideStore()

  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [showImportConfirm, setShowImportConfirm] = useState(false)
  const [pendingBackupData, setPendingBackupData] = useState<Awaited<ReturnType<typeof readBackupFile>> | null>(null)
  const [importMessage, setImportMessage] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleReset = () => {
    if (showResetConfirm) {
      clearStorage()
      resetSettings()
      window.location.reload()
    } else {
      setShowResetConfirm(true)
      setTimeout(() => setShowResetConfirm(false), 3000)
    }
  }

  const handleExport = () => {
    exportBackup(
      employees,
      records,
      {
        defaultHourlyWage,
        enableWeeklyHolidayPay,
        defaultBreakMinutes,
        weekStartDay,
      },
      overrides
    )
  }

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const data = await readBackupFile(file)
      const validation = validateBackupData(data)

      if (!validation.valid) {
        alert(`백업 파일 오류: ${validation.message}`)
        return
      }

      setPendingBackupData(data)
      setImportMessage(validation.message)
      setShowImportConfirm(true)
    } catch (error) {
      alert(`파일을 읽을 수 없습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    }

    // 같은 파일 다시 선택 가능하도록 초기화
    e.target.value = ''
  }

  const handleImportConfirm = () => {
    if (!pendingBackupData) return

    // 데이터 복원
    setEmployees(pendingBackupData.employees)
    setRecords(pendingBackupData.workRecords)

    if (pendingBackupData.settings) {
      updateSettings(pendingBackupData.settings)
    }

    if (pendingBackupData.weeklyOverrides) {
      setOverrides(pendingBackupData.weeklyOverrides)
    }

    // 상태 초기화
    setShowImportConfirm(false)
    setPendingBackupData(null)
    setImportMessage('')

    alert('데이터가 성공적으로 복원되었습니다.')
  }

  const handleImportCancel = () => {
    setShowImportConfirm(false)
    setPendingBackupData(null)
    setImportMessage('')
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">설정</h2>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">기본 설정</CardTitle>
          <CardDescription>급여 계산에 사용되는 기본값을 설정합니다.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="defaultHourlyWage">기본 시급 (원)</Label>
            <Input
              id="defaultHourlyWage"
              type="number"
              min={0}
              value={defaultHourlyWage}
              onChange={(e) =>
                updateSettings({ defaultHourlyWage: Number(e.target.value) })
              }
            />
            <p className="text-xs text-muted-foreground">
              2026년 최저시급: 10,320원
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="defaultBreakMinutes">기본 휴게시간 (분)</Label>
            <Input
              id="defaultBreakMinutes"
              type="number"
              min={0}
              value={defaultBreakMinutes}
              onChange={(e) =>
                updateSettings({ defaultBreakMinutes: Number(e.target.value) })
              }
            />
          </div>

          <div className="space-y-2">
            <Label>주 시작일</Label>
            <Select
              value={weekStartDay}
              onValueChange={(value: 'monday' | 'sunday') =>
                updateSettings({ weekStartDay: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monday">월요일</SelectItem>
                <SelectItem value="sunday">일요일</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">주휴수당</CardTitle>
          <CardDescription>
            주 15시간 이상 근무 + 소정근로일 개근 시 주휴수당이 자동 계산됩니다.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <Label>주휴수당 자동 계산</Label>
              <p className="text-sm text-muted-foreground">
                활성화 시 급여에 주휴수당이 포함됩니다.
              </p>
            </div>
            <Switch
              checked={enableWeeklyHolidayPay}
              onChange={(e) =>
                updateSettings({ enableWeeklyHolidayPay: e.target.checked })
              }
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">주휴수당 계산 규칙</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <div className="p-3 bg-muted rounded-lg space-y-2">
            <p className="font-medium">발생 조건 (2가지 모두 충족):</p>
            <ul className="list-disc list-inside text-muted-foreground">
              <li>주 15시간 이상 근무</li>
              <li>소정근로일 개근 (지각/조퇴는 개근 인정)</li>
            </ul>
          </div>
          <div className="p-3 bg-muted rounded-lg space-y-2">
            <p className="font-medium">계산 공식:</p>
            <ul className="list-disc list-inside text-muted-foreground">
              <li>주 40시간 이상: 주휴수당 = 8시간 × 시급</li>
              <li>주 40시간 미만: 주휴시간 = 주간근무시간 ÷ 5 (최대 8시간)</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">데이터 백업</CardTitle>
          <CardDescription>
            직원 정보, 근무 기록, 설정을 파일로 백업하거나 복원합니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileSelect}
            className="hidden"
          />

          {showImportConfirm ? (
            <div className="p-4 border rounded-lg bg-muted/50 space-y-3">
              <p className="text-sm font-medium">데이터를 복원하시겠습니까?</p>
              <p className="text-sm text-muted-foreground">{importMessage}</p>
              <p className="text-sm text-destructive">기존 데이터가 모두 덮어쓰기됩니다.</p>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleImportConfirm}>
                  복원하기
                </Button>
                <Button size="sm" variant="outline" onClick={handleImportCancel}>
                  취소
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleExport} className="flex-1">
                <Download className="h-4 w-4 mr-2" />
                내보내기
              </Button>
              <Button variant="outline" onClick={handleImportClick} className="flex-1">
                <Upload className="h-4 w-4 mr-2" />
                가져오기
              </Button>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            백업 파일을 카카오톡이나 이메일로 보관할 수 있습니다.
          </p>
        </CardContent>
      </Card>

      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-base text-destructive">데이터 초기화</CardTitle>
          <CardDescription>
            모든 직원, 근무 기록, 설정이 삭제됩니다. 이 작업은 되돌릴 수 없습니다.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            onClick={handleReset}
          >
            {showResetConfirm ? '다시 클릭하여 확인' : '모든 데이터 초기화'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
