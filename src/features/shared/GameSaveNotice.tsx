import type { SaveStatus } from './useGameSession'

export function GameSaveNotice({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  const labels: Record<SaveStatus, string> = {
    local: 'هذه نتيجة محلية غير محفوظة وغير موثّقة.',
    saving: 'جارٍ حفظ النتيجة غير الموثّقة...',
    saved: 'حُفظت النتيجة بوصفها غير موثّقة.',
    'saved-no-awards': 'حُفظت النتيجة، وتعذّر تحديث الإنجازات.',
    error: 'تعذّر حفظ النتيجة. يمكنك إعادة المحاولة.',
  }
  return <div className="save-notice" role="status">
    <span>{labels[status]}</span>
    {status === 'error' && <button type="button" className="outline-button" onClick={onRetry}>إعادة المحاولة</button>}
  </div>
}
