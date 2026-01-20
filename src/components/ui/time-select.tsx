import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface TimeSelectProps {
  value: string // "HH:MM" format
  onChange: (value: string) => void
  disabled?: boolean
  className?: string
  compact?: boolean // 모바일용 컴팩트 모드
}

// 시간 옵션 생성 (0~23시)
const HOURS = Array.from({ length: 24 }, (_, i) => ({
  value: i.toString().padStart(2, '0'),
  label: `${i}시`,
}))

// 분 옵션 (0분, 30분만)
const MINUTES = [
  { value: '00', label: '0분' },
  { value: '30', label: '30분' },
]

export function TimeSelect({ value, onChange, disabled, className, compact }: TimeSelectProps) {
  const [hour, minute] = value.split(':')

  const handleHourChange = (newHour: string) => {
    onChange(`${newHour}:${minute}`)
  }

  const handleMinuteChange = (newMinute: string) => {
    onChange(`${hour}:${newMinute}`)
  }

  const currentHourLabel = HOURS.find((h) => h.value === hour)?.label || `${parseInt(hour)}시`
  const currentMinuteLabel = MINUTES.find((m) => m.value === minute)?.label || `${parseInt(minute)}분`

  return (
    <div className={cn('flex gap-1', className)}>
      <Select value={hour} onValueChange={handleHourChange} disabled={disabled}>
        <SelectTrigger className={cn("h-8 text-sm", compact ? "w-[60px] px-2" : "w-[80px]")}>
          <span>{currentHourLabel}</span>
        </SelectTrigger>
        <SelectContent>
          {HOURS.map((h) => (
            <SelectItem key={h.value} value={h.value}>
              {h.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={minute} onValueChange={handleMinuteChange} disabled={disabled}>
        <SelectTrigger className={cn("h-8 text-sm", compact ? "w-[60px] px-2" : "w-[80px]")}>
          <span>{currentMinuteLabel}</span>
        </SelectTrigger>
        <SelectContent>
          {MINUTES.map((m) => (
            <SelectItem key={m.value} value={m.value}>
              {m.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
