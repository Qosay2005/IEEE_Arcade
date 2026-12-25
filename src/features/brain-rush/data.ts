import { shuffle } from '../shared/utils'
import type { ContentRecord } from '../../data/types'

export const categories = ['رياضيات', 'تفكير منطقي', 'معلومات عامة'] as const
export type Category = string
type QuestionSeed = readonly [string, string, string, string, string]
export interface Question { prompt: string; options: string[]; correct: string; explanation?: string; round?: { difficulty: string; points: number; seconds: number; penalty?: number } }
export const rounds = [
  { difficulty: 'سهل', points: 10, seconds: 30 },
  { difficulty: 'سهل إلى متوسط', points: 15, seconds: 25 },
  { difficulty: 'متوسط', points: 20, seconds: 20 },
  { difficulty: 'متوسط إلى صعب', points: 25, seconds: 15 },
  { difficulty: 'صعب', points: 30, seconds: 10 },
] as const

// Each category has three questions per difficulty, in ascending order.
export const questionBank: Record<typeof categories[number], readonly (readonly QuestionSeed[])[]> = {
  'رياضيات': [
    [
      ['كم يساوي ٣ + ٤؟', '٧', '٥', '٦', '٨'],
      ['كم ضلعًا للمثلث؟', '٣', '٢', '٤', '٥'],
      ['كم يساوي ٩ − ٢؟', '٧', '٦', '٨', '١١'],
    ],
    [
      ['كم يساوي ٦ × ٤؟', '٢٤', '١٨', '٢٠', '٢٨'],
      ['ما نصف العدد ٣٦؟', '١٨', '١٦', '١٩', '١٢'],
      ['محيط مربع طول ضلعه ٥، كم يساوي؟', '٢٠', '١٠', '١٥', '٢٥'],
    ],
    [
      ['ما ناتج ١٢²؟', '١٤٤', '١٢٤', '١٢٢', '١٦٤'],
      ['ما ٢٥٪ من ٨٠؟', '٢٠', '١٥', '٢٥', '٤٠'],
      ['إذا كان ٣س = ٢٧، فما س؟', '٩', '٦', '٨', '١٢'],
    ],
    [
      ['ما مساحة دائرة نصف قطرها ٣ بدلالة ط؟', '٩ط', '٦ط', '٣ط', '١٨ط'],
      ['ما ناتج ٢³ × ٢²؟', '٣٢', '١٦', '٢٤', '٦٤'],
      ['متوسط ٤ و٨ و١٢ يساوي؟', '٨', '٦', '٩', '١٠'],
    ],
    [
      ['ما مجموع الزوايا الداخلية لسداسي؟', '٧٢٠°', '٥٤٠°', '٩٠٠°', '٣٦٠°'],
      ['إذا كان س + ص = ٧ وس − ص = ٣، فما س؟', '٥', '٤', '٣', '٦'],
      ['كم طريقة لترتيب ٤ كتب مختلفة في صف؟', '٢٤', '١٦', '١٢', '٣٢'],
    ],
  ],
  'تفكير منطقي': [
    [
      ['ما العدد التالي: ٢، ٤، ٦، ؟', '٨', '٧', '٩', '١٠'],
      ['أي كلمة لا تنتمي للمجموعة؟', 'كرسي', 'تفاحة', 'موزة', 'برتقالة'],
      ['إذا كان اليوم الاثنين، فما اليوم التالي؟', 'الثلاثاء', 'الأحد', 'الأربعاء', 'الجمعة'],
    ],
    [
      ['ما العدد التالي: ٣، ٦، ٩، ؟', '١٢', '١١', '١٥', '١٠'],
      ['كل القطط حيوانات، وهذا قط. ماذا نستنتج؟', 'هو حيوان', 'هو طائر', 'هو نبات', 'لا يمكن الاستنتاج'],
      ['ما العنصر التالي: أ، ب، ت، ث، ؟', 'ج', 'ح', 'د', 'خ'],
    ],
    [
      ['ما العدد التالي: ١، ٢، ٤، ٨، ؟', '١٦', '١٠', '١٢', '١٨'],
      ['ليلى أطول من سارة، وسارة أطول من هدى. من الأقصر؟', 'هدى', 'ليلى', 'سارة', 'متساويات'],
      ['إذا كانت كل المربعات مستطيلات، فهل كل مربع مستطيل؟', 'نعم', 'لا', 'أحيانًا فقط', 'لا توجد معلومات'],
    ],
    [
      ['ما العدد التالي: ٢، ٥، ١٠، ١٧، ؟', '٢٦', '٢٤', '٢٥', '٢٨'],
      ['أحمد قبل باسم، وباسم قبل جاد. من يأتي أولًا بينهم؟', 'أحمد', 'باسم', 'جاد', 'لا يمكن تحديده'],
      ['ما العدد التالي: ٨١، ٢٧، ٩، ٣، ؟', '١', '٠', '٢', '٦'],
    ],
    [
      ['ما العدد التالي: ١، ١، ٢، ٣، ٥، ٨، ؟', '١٣', '١١', '١٥', '١٦'],
      ['ثلاثة صناديق وكل ملصقاتها خاطئة. كم صندوقًا يكفي سحب ثمرة واحدة منه لتصحيحها؟', '١', '٢', '٣', '٤'],
      ['إذا كان كل أ من ب، ولا شيء من ب من ج، فهل يمكن أن يكون أ من ج؟', 'لا', 'نعم', 'أحيانًا', 'لا يمكن الجزم'],
    ],
  ],
  'معلومات عامة': [
    [
      ['ما عاصمة مصر؟', 'القاهرة', 'بيروت', 'عمان', 'تونس'],
      ['ما الكوكب المعروف بالكوكب الأحمر؟', 'المريخ', 'الزهرة', 'الأرض', 'زحل'],
      ['كم يومًا في الأسبوع؟', '٧', '٥', '٦', '٨'],
    ],
    [
      ['ما أكبر محيط على الأرض؟', 'الهادئ', 'الأطلسي', 'الهندي', 'المتجمد الشمالي'],
      ['ما الغاز الذي تمتصه النباتات في البناء الضوئي؟', 'ثاني أكسيد الكربون', 'الأكسجين', 'الهيليوم', 'الهيدروجين'],
      ['في أي قارة تقع اليابان؟', 'آسيا', 'أوروبا', 'أفريقيا', 'أمريكا الجنوبية'],
    ],
    [
      ['ما وحدة قياس شدة التيار الكهربائي؟', 'الأمبير', 'الفولت', 'الواط', 'الجول'],
      ['من رسم لوحة الموناليزا؟', 'ليوناردو دا فينشي', 'بيكاسو', 'فان غوخ', 'مونيه'],
      ['ما أسرع حيوان بري؟', 'الفهد', 'الأسد', 'الحصان', 'الذئب'],
    ],
    [
      ['ما الرمز الكيميائي للذهب؟', 'Au', 'Ag', 'Fe', 'Cu'],
      ['ما أكبر قمر في المجموعة الشمسية؟', 'غانيميد', 'تيتان', 'القمر', 'أوروبا'],
      ['في أي عام هبط الإنسان أول مرة على القمر؟', '١٩٦٩', '١٩٥٩', '١٩٧٢', '١٩٨١'],
    ],
    [
      ['ما العنصر الذي عدده الذري ٦؟', 'الكربون', 'الأكسجين', 'النيتروجين', 'البورون'],
      ['ما اسم أعمق خندق محيطي معروف؟', 'ماريانا', 'تونغا', 'بورتوريكو', 'جاوة'],
      ['ما اللغة التي كتب بها ابن سينا كتاب القانون في الطب؟', 'العربية', 'الفارسية', 'اليونانية', 'اللاتينية'],
    ],
  ],
}

export function makeQuestions(category: Category): Question[] {
  const bank = questionBank[category as typeof categories[number]] ?? questionBank[categories[0]]
  return bank.map(group => {
    const [prompt, correct, ...others] = shuffle(group)[0]
    return { prompt, correct, options: shuffle([correct, ...others]) }
  })
}


export function questionRound(question: Question, index: number): NonNullable<Question['round']> {
  return question.round ?? rounds[index]
}
export function catalogQuestions(records: ContentRecord[], category: Category): Question[] | null {
  const selected: Question[] = []
  for (let difficulty = 1; difficulty <= 5; difficulty++) {
    const candidates = records.filter(r => r.data.category === category && Number(r.data.difficulty) === difficulty &&
      Array.isArray(r.data.options) && r.data.options.length === 4 &&
      Number.isInteger(r.data.correctIndex) && Number(r.data.correctIndex) >= 0 && Number(r.data.correctIndex) < 4 &&
      Number(r.data.points) > 0 && Number(r.data.seconds) > 0)
    if (!candidates.length) return null
    const row = shuffle(candidates)[0]
    const options = (row.data.options as unknown[]).map(String)
    if (new Set(options).size !== 4) return null
    selected.push({ prompt: row.title, options: shuffle(options), correct: options[Number(row.data.correctIndex)],
      explanation: typeof row.data.explanation === 'string' ? row.data.explanation : undefined,
      round: { difficulty: rounds[difficulty - 1].difficulty, points: Number(row.data.points), seconds: Number(row.data.seconds) } })
  }
  return selected
}
