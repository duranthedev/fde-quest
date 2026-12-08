export type Card = { id: string; front: string; back: string }
type Review = { box: number; due: number }
export type Progress = {
  profile?: { level: string; goal: string; minutes: number; avatar: string };
  xp: number; completed: string[]; scores: Record<string, { correct: number; total: number }>;
  streak: number; lastDay: string; freeze: number; week: string; weeklyXp: number;
  reviews: Record<string, Review>; notes: Card[];
}
export const storageKey = 'fieldcraft-v1'
export const dayMs = 86_400_000
export const fresh = (): Progress => ({ xp: 0, completed: [], scores: {}, streak: 0, lastDay: '', freeze: 1, week: '', weeklyXp: 0, reviews: {}, notes: [] })
export const ranks = [{ name: 'Trainee FDE', xp: 0 }, { name: 'Junior FDE', xp: 120 }, { name: 'FDE', xp: 320 }, { name: 'Senior FDE', xp: 650 }]
export const rank = (xp: number) => ranks.reduce((level, tier, i) => xp >= tier.xp ? i : level, 0)
export const badgeKey = (stage: number) => `boss-${stage}`

export function load(): Progress {
  try {
    const saved = localStorage.getItem(storageKey)
    return saved ? { ...fresh(), ...JSON.parse(saved) } : fresh()
  } catch { return fresh() }
}

const localDate = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10)
export function weekKey(date = new Date()) {
  const day = localDate(date)
  return dayKey(day - ((new Date(day).getUTCDay() + 6) % 7) * dayMs)
}
const gap = (p: Progress, date: Date) => p.lastDay ? (localDate(date) - Date.parse(p.lastDay)) / dayMs : Infinity
export function effectiveStreak(p: Progress, date = new Date()) {
  return gap(p, date) <= 1 + p.freeze ? p.streak : 0
}
export function reward(p: Progress, xp: number, date = new Date()): Progress {
  const week = weekKey(date)
  const elapsed = gap(p, date)
  const continued = elapsed > 0 && elapsed <= 1 + p.freeze
  return { ...p, xp: p.xp + xp, weeklyXp: (p.week === week ? p.weeklyXp : 0) + xp, week,
    streak: elapsed === 0 ? p.streak : continued ? p.streak + 1 : 1,
    lastDay: dayKey(localDate(date)), freeze: continued && elapsed > 1 ? p.freeze - (elapsed - 1) : p.freeze }
}

export function review(prior: Review | undefined, gotIt: boolean, now = Date.now()): Review {
  if (!gotIt) return { box: 1, due: now }
  const box = Math.min(5, (prior?.box ?? 1) + 1)
  return { box, due: now + [0, 0, 1, 3, 7, 14][box] * dayMs }
}

export function notesToCards(notes: string): Card[] {
  return notes.trim().split(/\n+|(?<=\.)\s+(?=[A-Z])/)
    .map(line => line.trim().replace(/^(?:[-*•]|\d+\.)\s*/, ''))
    .filter(Boolean).slice(0, 40).map((line, i) => {
      const q = line.match(/^(.+?\?)\s*(.+)$/)
      const term = line.match(/^([^:]{1,85}):\s*(.+)$/)
      const words = line.split(/\s+/)
      return {
        id: `note-${Date.now()}-${i}`,
        front: q ? q[1] : term ? `What is ${term[1]}?` : `Recall: ${words.slice(0, 4).join(' ')}${words.length > 4 ? '…' : ''}`,
        back: q ? q[2] : term ? term[2] : line,
      }
    })
}
