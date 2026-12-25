import type { ReactNode } from 'react'

export function DataState({ loading, error, retry, children }: { loading: boolean; error: boolean; retry: () => void; children: ReactNode }) {
  if (loading) return <p className="data-state" role="status">جارٍ تحميل البيانات...</p>
  if (error) return <div className="data-state" role="alert"><p>تعذّر تحميل البيانات. تحقق من الاتصال وإعداد قاعدة البيانات.</p>
    <button className="outline-button" onClick={retry} type="button">إعادة المحاولة</button></div>
  return <>{children}</>
}
export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="data-state">{children}</p>
}
export function Pagination({ page, onPage, hasNext }: { page: number; onPage: (page: number) => void; hasNext: boolean }) {
  return <nav className="pagination" aria-label="صفحات النتائج">
    <button type="button" className="outline-button" disabled={page === 0} onClick={() => onPage(page - 1)}>السابق</button>
    <span>الصفحة {page + 1}</span>
    <button type="button" className="outline-button" disabled={!hasNext} onClick={() => onPage(page + 1)}>التالي</button>
  </nav>
}
