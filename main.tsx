import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, ArrowRight, AudioLines, BookOpen, BrainCircuit, Check, ChevronRight, CircleUserRound, Clock3, Code2, Compass, Flag, Flame, GitFork, Layers3, Map, Medal, MessageCircle, NotebookPen, Orbit, Rocket, ShieldAlert, Snowflake, Sparkles, Target, Trophy, Unplug, Zap } from 'lucide-react'
import { sources, stages } from './curriculum'
import { Architect, Boss, Flashcards, Roleplay, SpeedQuiz } from './practice'
import type { RecordActivity } from './practice'
import { badgeKey, effectiveStreak, fresh, load, notesToCards, rank, ranks, review, reward, storageKey, weekKey } from './progress'
import type { Progress } from './progress'
import './style.css'

const marks = [Compass, Unplug, BrainCircuit, MessageCircle, Layers3, Rocket]
const colors = ['purple', 'blue', 'mint', 'pink', 'orange', 'teal']
const tracks = [
  { id: 'lesson', label: 'Lesson', detail: 'Learn the playbook', icon: BookOpen },
  { id: 'flashcards', label: 'Flashcards', detail: 'Build recall', icon: Layers3 },
  { id: 'quiz', label: 'Speed quiz', detail: 'Race the clock', icon: Clock3 },
  { id: 'roleplay', label: 'Client role-play', detail: 'Practice discovery and pitching', icon: MessageCircle },
  { id: 'architecture', label: 'Architecture builder', detail: 'Assemble a solution', icon: GitFork },
  { id: 'boss', label: 'Boss fight', detail: 'Handle a client escalation', icon: ShieldAlert },
]
const avatars = [{ name: 'Pathfinder', icon: Compass }, { name: 'Builder', icon: Code2 }, { name: 'Explorer', icon: Rocket }, { name: 'Strategist', icon: Target }]
const goals = ['Land an FDE role', 'Switch from SE or PM', 'Sharpen my client skills']
const questions = ['How comfortable are you writing and debugging code?', 'How comfortable are you integrating with an API?', 'How comfortable are you working with datasets?', 'How comfortable are you talking to customers?', 'How comfortable are you deploying software?']
const levels = ['Beginner', 'Intermediate']
const pad = (n: number) => String(n).padStart(2, '0')
const stageRoute = (page: string, i: number) => `#/${page}/${i + 1}`

function Brand() {
  return <a href="#/map" className="brand" aria-label="Fieldcraft home"><span><Compass size={22} strokeWidth={2.5}/></span><strong>Fieldcraft</strong></a>
}

function Avatar({ avatar, size = 24 }: { avatar?: string; size?: number }) {
  const Mark = avatars.find(a => a.name === avatar)?.icon ?? CircleUserRound
  return <span className="avatar"><Mark size={size}/></span>
}

function Onboarding({ finish }: { finish: (profile: NonNullable<Progress['profile']>) => void }) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [goal, setGoal] = useState(goals[0])
  const [minutes, setMinutes] = useState(10)
  const [avatar, setAvatar] = useState(avatars[0].name)
  const level = levels[Number(answers.reduce((a, n) => a + n, 0) >= 6)]
  return <div className="onboarding"><header><Brand/><span className="early"><Flag size={15}/> Field training</span></header><main className="onboarding-grid" id="main">
    <section className="onboarding-art"><div className="onboarding-copy"><span className="eyebrow"><Sparkles size={15}/> Your first field mission</span><h1>From builder<br/>to <em>field engineer.</em></h1><p>Learn to diagnose, build, and ship with customers. One small mission at a time.</p></div><div className="onboard-orbit"><Orbit size={182} strokeWidth={0.9}/><span><Compass size={63} strokeWidth={1.4}/></span></div><div className="onboarding-bottom"><strong>06</strong> stages <i/> <strong>01</strong> career mission</div></section>
    <section className="setup">
      <div className="toolbar"><span className="eyebrow">Set up your journey</span><span>Step {step + 1} of 7</span></div><progress max={7} value={step + 1} aria-label="Onboarding progress"/>
      {step < 5 ? <><h2>{questions[step]}</h2><p className="muted">This helps us place you at the right learning level.</p><div className="choices">{['Just getting started', 'Can do it with some guidance', 'Can do it independently'].map((label, i) => <button className={`choice ${answers[step] === i ? 'selected' : ''}`} key={label} aria-pressed={answers[step] === i} onClick={() => setAnswers(answers.map((n, pos) => pos === step ? i : n).concat(answers.length === step ? [i] : []))}><span>{i + 1}</span>{label}{answers[step] === i && <Check size={18}/>}</button>)}</div></> :
       step === 5 ? <><h2>What are you working toward?</h2><p className="muted">Your starting level is <strong>{level}</strong>. Pick a goal and a daily pace.</p><div className="choices">{goals.map(label => <button key={label} className={`choice ${goal === label ? 'selected' : ''}`} aria-pressed={goal === label} onClick={() => setGoal(label)}><Target size={18}/>{label}</button>)}</div><p className="label">Minutes per day</p><div className="controls">{[5, 10, 15, 20].map(n => <button key={n} className={`component ${minutes === n ? 'selected' : ''}`} aria-pressed={minutes === n} onClick={() => setMinutes(n)}>{n} min</button>)}</div></> :
       <><h2>Choose your field avatar</h2><p className="muted">You’ll start at the career rank of <strong>Trainee FDE</strong>.</p><div className="avatar-options">{avatars.map(a => <button key={a.name} className={`component ${avatar === a.name ? 'selected' : ''}`} aria-pressed={avatar === a.name} onClick={() => setAvatar(a.name)}><Avatar avatar={a.name}/>{a.name}</button>)}</div></>}
      <div className="spread setup-bottom"><button className="button secondary" disabled={!step} onClick={() => setStep(step - 1)}><ArrowLeft size={18}/> Back</button><button className="button primary" disabled={step < 5 && answers[step] === undefined} onClick={() => step === 6 ? finish({ level, goal, minutes, avatar }) : setStep(step + 1)}>{step === 6 ? 'Start learning' : 'Continue'} <ArrowRight size={18}/></button></div>
    </section>
  </main></div>
}

function Shell({ page, p, children }: { page: string; p: Progress; children: React.ReactNode }) {
  const sections = [{ id: 'map', icon: Map, label: 'Learning map' }, { id: 'notes', icon: NotebookPen, label: 'My notes' }, { id: 'profile', icon: Trophy, label: 'Profile & badges' }]
  const active = ['notes', 'profile'].includes(page) ? page : 'map'
  return <div className="shell"><a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a><aside className="sidebar">
    <Brand/><div className="sidebar-body"><span className="eyebrow side-label">Workspace</span><nav aria-label="Main navigation">{sections.map(({ id, icon: Icon, label }) => <a key={id} href={`#/${id}`} className={active === id ? 'active' : ''} aria-current={active === id ? 'page' : undefined}><Icon size={19}/>{label}</a>)}</nav></div>
    <a href="#/profile" className="sidebar-user"><Avatar avatar={p.profile?.avatar}/><span><strong>{p.profile?.avatar ?? 'Trainee'}</strong><small>{ranks[rank(p.xp)].name}</small></span><ChevronRight size={16}/></a></aside>
    <div className="workspace"><header className="topbar"><span className="crumb"><Compass size={17}/> Field training <ChevronRight size={14}/> <strong>{sections.find(s => s.id === active)?.label}</strong></span><div className="top-stats"><span title="Daily streak"><Flame size={19}/> {effectiveStreak(p)}</span><span title="Total XP"><Zap size={18}/> {p.xp} XP</span><a href="#/profile" aria-label="Open profile"><Avatar avatar={p.profile?.avatar} size={19}/></a></div></header><main id="main" tabIndex={-1} className="content">{children}</main></div>
  </div>
}

function Dashboard({ p }: { p: Progress }) {
  const bosses = stages.filter((_, i) => p.completed.includes(badgeKey(i))).length
  const next = stages.findIndex((_, i) => !p.completed.includes(badgeKey(i)))
  const stageIndex = next < 0 ? 0 : next
  const measures = stages.map((_, i) => Object.entries(p.scores).filter(([key]) => key.endsWith(`-${i}`)).reduce(([correct, total], [, s]) => [correct + s.correct, total + s.total], [0, 0]))
  const practiced = measures.flatMap(([correct, total], i) => total ? [{ i, rate: correct / total }] : []).sort((a, b) => a.rate - b.rate)
  const weakest = practiced[0]?.i ?? stageIndex
  return <>
    <div className="page-heading"><span className="eyebrow purple-text"><span className="dot"/> Your field training</span><h1>Learning map</h1><p>Build the skills to become a forward deployed engineer.</p></div>
    <section className="hero"><div><span className="hero-tag"><Flag size={14}/> {next < 0 ? 'All stages cleared' : 'Your next mission'}</span><h2>{next < 0 ? 'Keep your skills sharp' : stages[stageIndex].name}</h2><p>{next < 0 ? 'Revisit any stage for a fresh round of practice.' : stages[stageIndex].summary}</p><a className="button primary" href={stageRoute('lesson', stageIndex)}>{p.completed.length ? 'Continue learning' : 'Start learning'} <ArrowRight size={18}/></a></div><div className="hero-art" aria-hidden="true"><span className="art-orbit"><span className="art-orbit inner"/></span><span className="art-compass"><Compass size={76} strokeWidth={1.25}/></span><span className="art-pip pip-a"><Sparkles size={19}/></span><span className="art-pip pip-b"><Flag size={17}/></span><span className="art-pip pip-c"><Zap size={16}/></span></div></section>
    <div className="metrics"><div><span className="feature-icon purple"><Medal size={20}/></span><span><strong>{bosses} / 6</strong><small>Stages cleared</small></span></div><div><span className="feature-icon orange"><Flame size={20}/></span><span><strong>{effectiveStreak(p)} day{effectiveStreak(p) === 1 ? '' : 's'}</strong><small>Daily streak</small></span></div><div><span className="feature-icon mint"><Target size={20}/></span><span><strong>{p.profile?.minutes ?? 10} min</strong><small>Daily target</small></span></div></div>
    <section className="map-section"><div className="spread section-heading"><div><h2>The field path</h2><p>Six stages. Each ends with a client challenge.</p></div><span className="pill"><Map size={15}/> 6 stages</span></div>
      <div className="stage-grid">{stages.map((stage, i) => {
        const Mark = marks[i]
        const complete = p.completed.includes(badgeKey(i))
        return <a key={stage.name} className={`stage-card ${i === next ? 'current' : ''}`} href={stageRoute('lesson', i)}><div className="spread"><span className={`feature-icon ${colors[i]}`}><Mark size={23}/></span><span className={`stage-status ${complete ? 'cleared' : i === next ? 'current-status' : ''}`}>{complete ? <><Check size={13}/> Cleared</> : i === next ? 'Next up' : `Stage ${pad(i + 1)}`}</span></div><h3>{stage.name}</h3><p>{stage.summary}</p><span className="stage-footer">{stage.lessons.length} lessons · 5 challenges <ArrowRight size={18}/></span></a>
      })}</div>
    </section>
    <section className="practice-next"><span className="feature-icon blue"><AudioLines size={22}/></span><div><strong>Practice next</strong><p>{practiced.length ? `Your lowest scored skill: ${stages[weakest].name}.` : `Warm up with a quick round of ${stages[weakest].name.toLowerCase()}.`}</p></div><a className="button secondary" href={stageRoute('quiz', weakest)}>Start a quiz <ArrowRight size={17}/></a></section>
  </>
}

function Lesson({ index, p, record }: { index: number; p: Progress; record: RecordActivity }) {
  const stage = stages[index]
  const [current, setCurrent] = useState(() => {
    const next = stage.lessons.findIndex((_, i) => !p.completed.includes(`lesson-${index}-${i}`))
    return Math.max(0, next)
  })
  const lesson = stage.lessons[current]
  const key = `lesson-${index}-${current}`
  const complete = p.completed.includes(key)
  const source = sources[lesson.source]
  return <div className="lesson-layout">
    <article className="activity lesson"><div className="toolbar"><strong><BookOpen size={18}/> Lesson {current + 1} of {stage.lessons.length}</strong><span><Clock3 size={16}/> 3 min</span></div><h2>{lesson.title}</h2><p className="lesson-text">{lesson.text}</p><div className="example"><span className="eyebrow purple-text"><Sparkles size={15}/> In the field</span><p>{lesson.example}</p></div><p className="source">Reference: <a href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a></p>
      <div className="controls"><button className="button primary" disabled={complete} onClick={() => record(key, 20)}>{complete ? <><Check size={17}/> Completed</> : <>Mark complete <Zap size={17}/></>}</button>{current + 1 < stage.lessons.length ? <button className="button secondary" onClick={() => setCurrent(current + 1)}>Next lesson <ArrowRight size={17}/></button> : <a className="button secondary" href={stageRoute('flashcards', index)}>Practice flashcards <ArrowRight size={17}/></a>}</div>
    </article>
    <aside className="activity lesson-list"><span className="eyebrow">Stage lessons</span>{stage.lessons.map((item, i) => <button className={current === i ? 'current' : ''} key={item.title} onClick={() => setCurrent(i)}><span>{p.completed.includes(`lesson-${index}-${i}`) ? <Check size={17}/> : pad(i + 1)}</span>{item.title}</button>)}</aside>
  </div>
}

function StagePage({ page, index, p, record, onReview }: { page: string; index: number; p: Progress; record: RecordActivity; onReview: (id: string, got: boolean, index?: number) => void }) {
  const stage = stages[index]
  const cards = stage.quiz.map(([front, choices, answer, hint], i) => ({ id: `card-${index}-${i}`, front, back: `${choices[answer]}. ${hint}` }))
  const props = { stage, index, record }
  return <><a className="back-link" href="#/map"><ArrowLeft size={17}/> Learning map</a><div className="page-heading"><span className="eyebrow purple-text"><span className="dot"/> Stage {pad(index + 1)} · {tracks.find(t => t.id === page)?.label}</span><h1>{page === 'lesson' ? stage.name : tracks.find(t => t.id === page)?.label}</h1><p>{page === 'lesson' ? stage.summary : stage.name}</p></div>
    <nav className="stage-nav" aria-label="Stage activities">{tracks.map(({ id, label, icon: Mark }) => <a className={id === page ? 'active' : ''} aria-current={id === page ? 'page' : undefined} href={stageRoute(id, index)} key={id}><Mark size={16}/>{label}</a>)}</nav>
    {page === 'lesson' ? <Lesson index={index} p={p} record={record}/> : page === 'flashcards' ? <Flashcards cards={cards} reviews={p.reviews} onReview={(id, got) => onReview(id, got, index)}/> : page === 'quiz' ? <SpeedQuiz {...props}/> : page === 'roleplay' ? <Roleplay {...props}/> : page === 'architecture' ? <Architect {...props}/> : <Boss {...props} cleared={p.completed.includes(badgeKey(index))}/>}
  </>
}

function Notes({ p, save }: { p: Progress; save: (notes: Progress['notes']) => void }) {
  const [input, setInput] = useState('')
  return <><div className="page-heading"><span className="eyebrow purple-text"><span className="dot"/> Your study material</span><h1>My notes</h1><p>Turn your own field notes into cards you can practice.</p></div><div className="lesson-layout"><section className="activity"><h2>Bring your own notes</h2><p className="muted">Try one idea per line, with a term and definition or a question and answer.</p><form onSubmit={e => { e.preventDefault(); const cards = notesToCards(input); if (cards.length) { save([...p.notes, ...cards]); setInput('') } }}><label htmlFor="note-text">Paste your notes</label><textarea rows={8} id="note-text" placeholder={'Idempotency: Repeating an operation has no additional effect.\nWhat is a canary rollout? A release to a small group before wider rollout.'} maxLength={10000} value={input} onChange={e => setInput(e.target.value)}/><button className="button primary" disabled={!input.trim()}><Sparkles size={18}/> Generate flashcards</button></form></section><section className="activity note-deck"><span className="feature-icon purple"><Layers3/></span><h2>Your deck</h2><p className="muted" aria-live="polite">{p.notes.length} saved card{p.notes.length === 1 ? '' : 's'}</p>{p.notes.length > 0 && <><ul>{p.notes.slice(-5).reverse().map(card => <li key={card.id}>{card.front}</li>)}</ul><a className="button secondary" href="#/flashcards/notes">Practice my cards <ArrowRight size={18}/></a></>}</section></div></>
}

function Profile({ p, reset }: { p: Progress; reset: () => void }) {
  const [confirm, setConfirm] = useState(false)
  const level = rank(p.xp)
  const next = ranks[level + 1]
  const weekly = p.week === weekKey() ? p.weeklyXp : 0
  const peers = [{ name: 'Avery', xp: 166 }, { name: 'Riley', xp: 128 }, { name: 'Morgan', xp: 96 }, { name: 'Casey', xp: 70 }, { name: 'You', xp: weekly }].sort((a, b) => b.xp - a.xp)
  return <><div className="page-heading"><span className="eyebrow purple-text"><span className="dot"/> Career progress</span><h1>Profile & badges</h1><p>See how far you’ve come and what’s next.</p></div><div className="lesson-layout"><section className="activity profile-card"><div className="profile-intro"><Avatar avatar={p.profile?.avatar} size={30}/><div><h2>{ranks[level].name}</h2><p className="muted">{p.profile ? `${p.profile.level} · ${p.profile.goal}` : 'Start onboarding to set your learning goals.'}</p></div></div><div className="toolbar"><strong><Zap size={18}/> {p.xp} total XP</strong><span>{next ? `Next: ${next.name} at ${next.xp} XP` : 'Top rank reached'}</span></div><progress max={next?.xp ?? ranks[level].xp} value={p.xp} aria-label="Career rank progress"/><p className="freeze"><Snowflake size={17}/> {p.freeze} streak freeze{p.freeze === 1 ? '' : 's'} available · automatically covers one missed day</p><div className="rank-list">{ranks.map((r, i) => <span key={r.name} className={i <= level ? 'cleared' : ''}>{r.name}</span>)}</div></section>
    <section className="activity leaderboard"><h2><Trophy size={21}/> Weekly leaderboard</h2><p className="muted">You and simulated peers. Resets Mondays.</p><ol>{peers.map((peer, i) => <li key={peer.name} className={peer.name === 'You' ? 'you' : ''}><span>{pad(i + 1)}</span><strong>{peer.name}</strong><span>{peer.xp} XP</span></li>)}</ol></section></div>
    <section className="map-section"><div className="section-heading"><h2>Skill badges</h2><p>Clear each boss fight to unlock its badge.</p></div><div className="stage-grid">{stages.map((stage, i) => <div className="stage-card badge-card" key={stage.name}><span className={`feature-icon ${p.completed.includes(badgeKey(i)) ? colors[i] : ''}`}><Medal size={23}/></span><h3>{stage.badge}</h3><p>{p.completed.includes(badgeKey(i)) ? 'Unlocked' : 'Not yet unlocked'}</p></div>)}</div></section>
    <section className="practice-next reset"><div><strong>Reset progress</strong><p>This removes your profile, scores, and notes from this browser.</p></div>{confirm ? <div className="controls"><button className="button danger" onClick={reset}>Confirm reset</button><button className="button secondary" onClick={() => setConfirm(false)}>Cancel</button></div> : <button className="button secondary" onClick={() => setConfirm(true)}>Reset progress</button>}</section>
  </>
}

function App() {
  const [p, setP] = useState(load)
  const [path, setPath] = useState(() => window.location.hash)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const change = () => { setPath(window.location.hash); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(p)) } catch { /* storage can be disabled */ }
  }, [p])
  const career = rank(p.xp)
  const [lastRank, setLastRank] = useState(career)
  useEffect(() => {
    if (career > lastRank) setNotice(ranks[career].name)
    setLastRank(career)
  }, [career, lastRank])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3600)
    return () => window.clearTimeout(timer)
  }, [notice])
  const record: RecordActivity = (key, points, grade) => setP(prev => {
    if (!grade && prev.completed.includes(key)) return prev
    const updated = reward(prev, points)
    return { ...updated, completed: points && !prev.completed.includes(key) ? [...prev.completed, key] : prev.completed,
      scores: grade ? { ...prev.scores, [key]: { correct: grade[0], total: grade[1] } } : prev.scores }
  })
  function onReview(id: string, got: boolean, index?: number) {
    setP(prev => {
      const updated = reward(prev, got ? 8 : 0)
      const key = `flashcards-${index}`
      const score = prev.scores[key] ?? { correct: 0, total: 0 }
      return { ...updated, reviews: { ...prev.reviews, [id]: review(prev.reviews[id], got) },
        scores: index === undefined ? prev.scores : { ...prev.scores, [key]: { correct: score.correct + Number(got), total: score.total + 1 } } }
    })
  }
  const [, requested, segment] = path.split('/')
  const isStage = tracks.some(t => t.id === requested)
  const index = /^[1-6]$/.test(segment ?? '') ? Number(segment) - 1 : 0
  const notesDeck = requested === 'flashcards' && segment === 'notes'
  const page = notesDeck ? 'notes' : isStage || ['profile', 'notes', 'onboarding'].includes(requested) ? requested : p.profile ? 'map' : 'onboarding'
  if (page === 'onboarding') return <Onboarding finish={profile => { setP(prev => ({ ...prev, profile })); window.location.hash = '/map' }}/>
  return <Shell page={page} p={p}>
    {notesDeck ? <><a href="#/notes" className="back-link"><ArrowLeft size={17}/> My notes</a><div className="page-heading"><span className="eyebrow purple-text">Your study material</span><h1>My flashcards</h1><p>Review the cards you generated from notes.</p></div><Flashcards cards={p.notes} reviews={p.reviews} onReview={onReview}/></> :
     isStage ? <StagePage key={`${page}-${index}`} page={page} index={index} p={p} record={record} onReview={onReview}/> :
     page === 'notes' ? <Notes p={p} save={notes => setP(prev => ({ ...prev, notes }))}/> :
     page === 'profile' ? <Profile p={p} reset={() => { setP(fresh()); window.location.hash = '/onboarding' }}/> : <Dashboard p={p}/>}
    {notice && <div className="celebration" role="status"><div className="confetti" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties}/>)}</div><Sparkles size={24}/><span><strong>Career rank unlocked</strong><small>{notice}</small></span></div>}
  </Shell>
}

createRoot(document.getElementById('root')!).render(<App/>)
