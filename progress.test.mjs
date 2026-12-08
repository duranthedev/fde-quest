import assert from 'node:assert/strict'
import test from 'node:test'
import { stages, sources } from './curriculum.ts'
import { dayMs, effectiveStreak, fresh, notesToCards, rank, review, reward } from './progress.ts'

test('a freeze automatically covers one missed day, but not a second', () => {
  const monday = reward(fresh(), 20, new Date(2025, 5, 2, 12))
  const wednesday = new Date(2025, 5, 4, 12)
  assert.equal(effectiveStreak(monday, wednesday), 1)
  const continued = reward(monday, 8, wednesday)
  assert.equal(continued.streak, 2)
  assert.equal(continued.freeze, 0)
  assert.equal(continued.weeklyXp, 28)
  const friday = new Date(2025, 5, 6, 12)
  assert.equal(effectiveStreak(continued, friday), 0)
  assert.equal(reward(continued, 8, friday).streak, 1)
})

test('weekly XP rolls over Mondays without downgrading career XP', () => {
  const sunday = reward(fresh(), 110, new Date(2025, 5, 1, 12))
  const monday = reward(sunday, 20, new Date(2025, 5, 2, 12))
  assert.equal(monday.weeklyXp, 20)
  assert.equal(monday.xp, 130)
  assert.equal(rank(monday.xp), 1)
})

test('Leitner intervals grow and a missed card immediately returns to box one', () => {
  const known = review(undefined, true, 100)
  assert.deepEqual(known, { box: 2, due: 100 + dayMs })
  const second = review(known, true, known.due)
  assert.deepEqual(second, { box: 3, due: 100 + 4 * dayMs })
  assert.deepEqual(review(second, false, second.due), { box: 1, due: second.due })
})

test('notes parse a term, question and unstructured sentence into recall cards', () => {
  const cards = notesToCards('• Baseline: Starting metric\nWhat is a pilot? A limited rollout.\nVerify the result with actual users.')
  assert.deepEqual(cards.map(({ front, back }) => [front, back]), [
    ['What is Baseline?', 'Starting metric'],
    ['What is a pilot?', 'A limited rollout.'],
    ['Recall: Verify the result with…', 'Verify the result with actual users.'],
  ])
  assert.deepEqual(notesToCards(' \n '), [])
})

test('all six stages have intact lessons, challenges and answers', () => {
  assert.equal(stages.length, 6)
  for (const stage of stages) {
    assert.equal(stage.lessons.length, 3)
    stage.lessons.forEach(lesson => assert.equal(new URL(sources[lesson.source].url).protocol, 'https:'))
    assert.equal(stage.rubric.length, 3)
    assert.equal(new Set([...stage.pipeline, stage.distractor]).size, 4)
    for (const [, options, answer, hint] of [...stage.quiz, stage.boss]) {
      assert.ok(options[answer])
      assert.ok(hint)
    }
  }
})
