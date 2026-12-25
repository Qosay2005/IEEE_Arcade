const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const cache = new Map()

function load(file) {
  const full = path.resolve(__dirname, '..', file)
  if (cache.has(full)) return cache.get(full)
  const source = fs.readFileSync(full, 'utf8')
  const js = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 })
  const exports = {}
  cache.set(full, exports)
  const localRequire = name => load(path.relative(path.resolve(__dirname, '..'), path.resolve(path.dirname(full), name + '.ts')))
  new Function('require', 'exports', js)(localRequire, exports)
  return exports
}
const brain = load('src/features/brain-rush/data.ts')
const memory = load('src/features/memory/data.ts')
const reaction = load('src/features/reaction/data.ts')
const room = load('src/features/escape-room/puzzles.ts')
const awards = load('src/data/achievements.ts')

test('brain catalog selects five increasing difficulties with four answers', () => {
  const rows = brain.questionBank['رياضيات'].flatMap((group, i) => group.map(([title, correct, ...wrong]) => ({
    title, data: { category: 'رياضيات', difficulty: i + 1, points: brain.rounds[i].points,
      seconds: brain.rounds[i].seconds, options: [correct, ...wrong], correctIndex: 0 },
  })))
  const questions = brain.catalogQuestions(rows, 'رياضيات')
  assert.equal(questions.length, 5)
  assert.equal(questions.reduce((n, q) => n + q.round.points, 0), 100)
  assert.ok(questions.every(q => q.options.length === 4 && q.options.includes(q.correct)))
  assert.equal(brain.catalogQuestions([], 'رياضيات'), null)
})
test('memory catalog respects paired card counts and scoring', () => {
  const rows = memory.memorySettings.levels.map((l, i) => ({ data: { ...l, level: i + 1, cards: l.pairs * 2, previewMs: 4000 } }))
  const levels = memory.catalogMemory(rows)
  assert.equal(memory.memoryScore(3, levels), 150)
  rows[0].data.cards = 99
  assert.equal(memory.catalogMemory(rows), null)
})
test('reaction catalog carries levels and targets', () => {
  const rows = Array.from({ length: 30 }, (_, i) => {
    const level = Math.floor(i / 3) + 1
    const c = reaction.makeChallenge(level, i % 3)
    return { data: { level, instruction: c.instruction, choices: c.choices, target: c.target,
      type: c.timing ? 'timing' : 'choice', seconds: c.windowMs / 1000, points: 20 } }
  })
  const catalog = reaction.catalogChallenges(rows)
  assert.equal(catalog.challenges.length, 30)
  assert.equal(reaction.reactionScore(10, [], catalog.levelPoints), 250)
  assert.equal(reaction.catalogChallenges([]), null)
})
test('escape catalog and score use configured points', () => {
  const rows = Array.from({ length: 5 }, (_, i) => ({ data: { order: i + 1, description: 'وصف', hint: 'تلميح', points: 10 } }))
  const catalog = room.catalogEscape(rows)
  assert.equal(room.escapeScore(5, true, catalog.points, 50), 100)
  assert.equal(room.catalogEscape([]), null)
  assert.equal(room.roomOptions({ seconds: 60 }).seconds, 60)
})
test('provisional achievement progress reflects best scores and distinct games', () => {
  const summary = { per_game: [
    { game_id: 'brain-rush', best_score: 100 }, { game_id: 'memory', best_score: 150 },
  ] }
  const progress = awards.achievementProgress(summary)
  assert.equal(progress.find(a => a.id === 'brain-master').progress, 100)
  assert.equal(progress.find(a => a.id === 'arcade-explorer').progress, 2)
  assert.equal(progress.find(a => a.id === 'first-victory').progress, 1)
})
