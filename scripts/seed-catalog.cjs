// Generate a one-time catalog migration from the local game definitions.
// Usage: node scripts/seed-catalog.cjs <new-migration-path>
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function loadData(relative) {
  const source = fs.readFileSync(path.join(__dirname, '..', relative), 'utf8')
  const js = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 })
  const exports = {}
  const load = name => {
    if (name === '../shared/utils') return { shuffle: values => [...values] }
    throw new Error('Unexpected data import: ' + name)
  }
  new Function('require', 'exports', js)(load, exports)
  return exports
}
function quote(value) { return "'" + String(value).replace(/'/g, "''") + "'" }
const rows = []
function add(table, title, data, order) {
  rows.push('insert into public.' + table + ' (title, data, display_order) values (' +
    quote(title) + ', ' + quote(JSON.stringify(data)) + '::jsonb, ' + order + ');')
}
const brain = loadData('src/features/brain-rush/data.ts')
let order = 0
for (const category of brain.categories) {
  brain.questionBank[category].forEach((group, difficulty) => {
    group.forEach(([title, correct, ...wrong]) => {
      const round = brain.rounds[difficulty]
      add('brain_rush_questions', title, { category, difficulty: difficulty + 1, points: round.points,
        seconds: round.seconds, options: [correct, ...wrong], correctIndex: 0 }, order++)
    })
  })
}
const reaction = loadData('src/features/reaction/data.ts')
for (let level = 1; level <= 10; level++) {
  for (let round = 0; round < 3; round++) {
    const c = reaction.makeChallenge(level, round)
    add('reaction_challenges', 'المستوى ' + level + ' · الجولة ' + (round + 1), {
      level, type: c.timing ? 'timing' : 'choice', instruction: c.instruction, choices: c.choices,
      target: c.target, timing: c.timing, seconds: c.windowMs / 1000, points: 20,
    }, (level - 1) * 3 + round)
  }
}
const memory = loadData('src/features/memory/data.ts').memorySettings
memory.levels.forEach((level, index) => add('memory_content', 'المستوى ' + (index + 1), {
  level: index + 1, cards: level.pairs * 2, pairs: level.pairs, mistakes: level.mistakes,
  previewMs: memory.previewMs, seconds: level.seconds, points: level.points,
}, index))
const room = loadData('src/features/escape-room/puzzles.ts')
const descriptions = [
  'ورقة مخفية خلف الصورة', 'ما العدد التالي في النمط؟', 'على الرف كتابان. في الدرج ثلاثة أقلام أكثر من عدد الكتب. كم قلمًا في الدرج؟',
  'أدخل الرمز المكوّن من ثلاثة أرقام بالترتيب.', 'ابحث عن المفتاح بين الكتب على الرف.',
]
descriptions.forEach((description, index) => add('escape_room_content', 'اللغز ' + (index + 1), {
  order: index + 1, type: ['object','pattern','logic','code','key'][index], description,
  hint: room.hints[index], dependencies: index ? [index] : [], points: room.escapeSettings.pointsPerPuzzle,
}, index))
if (!process.argv[2]) throw new Error('Provide a new migration path')
fs.writeFileSync(process.argv[2], '-- Initial editable game catalog. Values are ordinary application content.\n' + rows.join('\n') + '\n', { flag: 'wx' })
console.log('Created catalog migration with ' + rows.length + ' records.')
