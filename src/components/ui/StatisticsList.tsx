const labels: Record<string, string> = {
  category: 'الفئة', correct: 'صحيحة', wrong: 'خاطئة', unanswered: 'بلا إجابة', accuracy: 'الدقة',
  highestCompletedLevel: 'المستوى المكتمل', successfulRounds: 'الجولات الناجحة', failedAttempts: 'المحاولات الفاشلة',
  averageReactionMs: 'متوسط الاستجابة (مللي ثانية)', bestReactionMs: 'أفضل استجابة (مللي ثانية)',
  levelsCompleted: 'المستويات المكتملة', matchedPairs: 'الأزواج المطابقة', mistakes: 'الأخطاء',
  completion: 'نسبة الإكمال', escaped: 'تم الهروب', puzzlesSolved: 'الألغاز المحلولة',
  timeRemainingMs: 'الوقت المتبقي (مللي ثانية)', hintsUsed: 'التلميحات',
}
export function StatisticsList({ statistics }: { statistics: Record<string, unknown> }) {
  const entries = Object.entries(statistics ?? {}).filter(([key, value]) => key in labels &&
    ['number', 'string', 'boolean'].includes(typeof value))
  if (!entries.length) return <span>لا توجد تفاصيل.</span>
  return <dl className="statistics-list">{entries.map(([key, value]) => <div key={key}>
    <dt>{labels[key]}</dt><dd>{typeof value === 'boolean' ? (value ? 'نعم' : 'لا') : String(value)}</dd>
  </div>)}</dl>
}
