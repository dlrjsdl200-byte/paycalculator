import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '@/components/ui/button'
import { RefreshCw } from 'lucide-react'

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, r) {
      // 주기적으로 업데이트 확인 (1분마다)
      if (r) {
        setInterval(() => {
          r.update()
        }, 60 * 1000)
      }
    },
    onRegisterError(error) {
      console.error('SW registration error:', error)
    },
  })

  const handleUpdate = () => {
    updateServiceWorker(true)
  }

  if (!needRefresh) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50">
      <div className="bg-primary text-primary-foreground py-3 px-4 flex items-center justify-center gap-3">
        <RefreshCw className="h-4 w-4" />
        <span className="text-sm">새 버전이 있습니다.</span>
        <Button
          size="sm"
          variant="secondary"
          onClick={handleUpdate}
          className="text-xs font-medium h-7"
        >
          새로고침
        </Button>
      </div>
    </div>
  )
}
