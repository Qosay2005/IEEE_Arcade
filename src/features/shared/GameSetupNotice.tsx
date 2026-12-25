export function GameSetupNotice({ unavailable, fallback }: { unavailable: boolean; fallback: boolean }) {
  return unavailable ? <p role="status" className="data-note">هذه اللعبة غير متاحة حاليًا.</p> :
    fallback ? <p role="status" className="data-note">تعذّر تحميل الإعدادات المحفوظة. تُستخدم الإعدادات المحلية الافتراضية.</p> : null
}
