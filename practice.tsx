import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleHelp, Clock, FlipHorizontal, GitFork, MessageCircle, ShieldAlert, Sparkles, X, Zap } from 'lucide-react'
import type { Stage } from './curriculum'
import type { Card, Progress } from './progress'

export type RecordActivity = (key: string, xp: number, grade?: [number, number]) => void
type Base = { stage: Stage; index: number; record: RecordActivity }
const xp = (n: number) => <span className="xp"><Zap size={14}/> +{n} XP</span>

function Feedback({ good, title, hint, points }: { good: boolean; title?: string; hint: string; points?: number }) {
  return <div aria-live="polite" className={`feedback ${good ? 'good' : 'retry'}`}><div>{good ? <Check size={18}/> : <CircleHelp size={18}/>} <strong>{title ?? (good ? 'Nicely done' : 'Not quite yet')}</strong>{good && !!points && xp(points)}</div><p>{hint}</p></div>
}

export function Flashcards({ cards, reviews, onReview }: { cards: Card[]; reviews: Progress['reviews']; onReview: (id: string, gotIt: boolean) => void }) {
  const [queue, setQueue] = useState(() => cards.filter(card => !reviews[card.id] || reviews[card.id].due <= Date.now()))
  const [flipped, setFlipped] = useState(false)
  const [motion, setMotion] = useState<'got' | 'again' | ''>('')
  const [offset, setOffset] = useState(0)
  const [done, setDone] = useState(0)
  const [xpPop, setXpPop] = useState<number | null>(null)
  const start = useRef<number | null>(null)
  const skipClick = useRef(false)
  const timeout = useRef<number | undefined>(undefined)
  const xpTimeout = useRef<number | undefined>(undefined)
  const card = queue[0]
  function rate(gotIt: boolean) {
    if (!card || motion || !flipped) return
    setMotion(gotIt ? 'got' : 'again')
    setOffset(0)
    onReview(card.id, gotIt)
    if (gotIt) {
      setXpPop(done + 1)
      window.clearTimeout(xpTimeout.current)
      xpTimeout.current = window.setTimeout(() => setXpPop(null), 1600)
    }
    timeout.current = window.setTimeout(() => {
      setQueue(gotIt ? queue.slice(1) : [...queue.slice(1), card])
      if (gotIt) setDone(done + 1)
      setFlipped(false)
      setMotion('')
    }, 470)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, a')) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); rate(e.key === 'ArrowRight') }
      if (e.key === ' ' && e.target === document.body && card && !motion) { e.preventDefault(); setFlipped(v => !v) }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => () => {
    window.clearTimeout(timeout.current)
    window.clearTimeout(xpTimeout.current)
  }, [])
  return <div className="activity">
    <div className="toolbar flashcard-toolbar"><span>{done} mastered this round</span><span role="status" className="flashcard-reward">{xpPop !== null && <span className="xp" key={xpPop}><Zap size={14}/> +8 XP</span>}</span><span>{queue.length} due now</span></div>
    {card ? <>
      <button className={`flip-card ${motion}`} style={{ '--drag-x': `${offset}px` } as React.CSSProperties}
        onPointerDown={e => { if (!motion) { start.current = e.clientX; skipClick.current = false; e.currentTarget.setPointerCapture(e.pointerId) } }}
        onPointerMove={e => { if (start.current !== null) setOffset(e.clientX - start.current) }}
        onPointerCancel={() => { start.current = null; setOffset(0) }}
        onPointerUp={e => { const dx = start.current === null ? 0 : e.clientX - start.current; start.current = null; setOffset(0); if (Math.abs(dx) > 55 && flipped) { skipClick.current = true; rate(dx > 0) } }}
        onClick={() => { if (!skipClick.current && !motion) setFlipped(!flipped); skipClick.current = false }}>
        <span className="eyebrow">{flipped ? 'Answer' : 'Recall prompt'}</span><strong>{flipped ? card.back : card.front}</strong><span className="muted"><FlipHorizontal size={15}/> {flipped ? 'Tap to see prompt' : 'Tap to flip'}</span>
      </button>
      <div className="spread controls"><button className="button secondary" disabled={!flipped || !!motion} onClick={() => rate(false)}><ArrowLeft size={18}/> Review again</button><button className="button primary" disabled={!flipped || !!motion} onClick={() => rate(true)}>Got it <ArrowRight size={18}/></button></div>
      <p className="help" aria-live="polite">{motion === 'again' ? 'Tip: say the answer aloud. This card will come back in this round.' : 'Flip first, then swipe or use the left and right arrow keys.'}</p>
    </> : <div className="empty"><Check size={36}/><h2>{cards.length ? 'You’re all caught up' : 'No cards yet'}</h2><p>{cards.length ? 'Cards you know will come back at longer intervals.' : 'Turn your notes into cards to start reviewing.'}</p><a className="button secondary" href={cards.length ? '#/map' : '#/notes'}>{cards.length ? 'Back to the map' : 'Open my notes'}</a></div>}
  </div>
}

export function SpeedQuiz({ stage, index, record }: Base) {
  const [deadline, setDeadline] = useState(0)
  const [seconds, setSeconds] = useState(60)
  const [count, setCount] = useState(0)
  const [current, setCurrent] = useState(0)
  const [choice, setChoice] = useState<number | null>(null)
  const [retry, setRetry] = useState<number[]>([])
  const [phase, setPhase] = useState<'start' | 'round' | 'review' | 'done'>('start')
  const [retryChoice, setRetryChoice] = useState<number | null>(null)
  const total = stage.quiz.length
  function finish(correct: number, missed: number[]) {
    record(`quiz-${index}`, correct * 12, [correct, total])
    setPhase(missed.length ? 'review' : 'done')
    setRetry(missed)
  }
  useEffect(() => {
    if (phase !== 'round') return
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSeconds(remaining)
      if (!remaining) finish(count, [...retry, ...stage.quiz.map((_, i) => i).slice(current + (choice === null ? 0 : 1))])
    }
    const timer = window.setInterval(tick, 200)
    return () => window.clearInterval(timer)
  })
  function startRound() { setDeadline(Date.now() + 60000); setSeconds(60); setCurrent(0); setCount(0); setChoice(null); setRetry([]); setRetryChoice(null); setPhase('round') }
  function choose(i: number) {
    if (choice !== null) return
    setChoice(i)
    if (i === stage.quiz[current][2]) setCount(count + 1)
    else setRetry([...retry, current])
  }
  if (phase === 'start') return <div className="activity empty"><span className="feature-icon orange"><Clock/></span><h2>Ready for the clock?</h2><p>{total} questions · 60 seconds · 12 XP per correct answer</p><button className="button primary" onClick={startRound}>Start the round <ArrowRight size={18}/></button></div>
  if (phase === 'done') return <div className="activity empty"><span className="feature-icon green"><Check/></span><h2>Round complete</h2><p>{count} of {total} correct on the clock. {count * 12} XP earned.</p><button className="button primary" onClick={startRound}>Play again</button></div>
  if (phase === 'review') {
    const [question, options, answer, hint] = stage.quiz[retry[0]]
    return <div className="activity"><div className="toolbar"><strong>Review missed questions</strong><span>{retry.length} left</span></div><p className="muted">{count} of {total} correct on the clock · {count * 12} XP earned</p><h2>{question}</h2><Choices options={options} picked={retryChoice} answer={answer} onPick={setRetryChoice}/>{retryChoice !== null && <><Feedback good={retryChoice === answer} hint={hint}/><button className="button primary" onClick={() => { const remaining = retryChoice === answer ? retry.slice(1) : [...retry.slice(1), retry[0]]; setRetry(remaining); setRetryChoice(null); if (!remaining.length) setPhase('done') }}>Continue <ArrowRight size={18}/></button></>}</div>
  }
  const [question, options, answer, hint] = stage.quiz[current]
  return <div className="activity"><div className="toolbar"><strong>Question {current + 1} of {total}</strong><span><Clock size={17}/> {seconds}s left</span></div><progress max={60} value={seconds} aria-label="Quiz time remaining"/><h2>{question}</h2>
    <Choices options={options} picked={choice} answer={answer} onPick={choose}/>
    {choice !== null && <><Feedback good={choice === answer} hint={hint} points={12}/><button className="button primary" onClick={() => { if (current + 1 === total) finish(count, retry); else { setCurrent(current + 1); setChoice(null) } }}>{current + 1 === total ? 'Finish round' : 'Next question'} <ArrowRight size={18}/></button></>}
  </div>
}

function Choices({ options, picked, answer, onPick }: { options: string[]; picked: number | null; answer: number; onPick: (i: number) => void }) {
  return <div className="choices">{options.map((option, i) => <button className={`choice ${picked === i ? (answer === i ? 'good selected' : 'retry selected') : ''}`} disabled={picked !== null} key={option} onClick={() => onPick(i)}><span>{String.fromCharCode(65 + i)}</span>{option}{picked === i && (answer === i ? <Check size={18}/> : <X size={18}/>)}</button>)}</div>
}

export function Roleplay({ stage, index, record }: Base) {
  const [log, setLog] = useState<{ text: string; reply: string; good: boolean }[]>([])
  const [text, setText] = useState('')
  const step = log.length
  const correct = log.filter(line => line.good).length
  const meter = Math.min(100, 35 + correct * 21)
  const prompts = ['Ask a discovery question.', 'Propose a narrowly scoped next step.', 'Pitch the fix and explain how you’ll validate it.']
  function send(message: string) {
    if (!message.trim() || step >= 3) return
    const [, pattern, tip] = stage.rubric[step]
    const good = pattern.test(message)
    setLog([...log, { text: message.trim(), reply: good ? stage.replies[step] : `I need something more specific. ${tip} Here’s what I can share: ${stage.replies[step]}`, good }])
    setText('')
    if (step === 2) {
      const score = correct + Number(good)
      record(`roleplay-${index}`, score * 15, [score, 3])
    }
  }
  return <div className="activity">
    <div className="toolbar"><strong><MessageCircle size={18}/> {stage.client} · Simulated client</strong><span>{meter}% satisfaction</span></div>
    <progress max={100} value={meter} aria-label="Client satisfaction"/>
    <div className="chat"><p className="bubble">{stage.situation}</p>{log.map((line, i) => <div className="exchange" key={i}><p className="bubble outgoing">{line.text}</p><p className="bubble">{line.reply}</p></div>)}</div>
    {step < 3 ? <form onSubmit={e => { e.preventDefault(); send(text) }}><label htmlFor="client-reply">{prompts[step]}</label><p className="help">Focus: {stage.rubric[step][0].toLowerCase()}</p><textarea id="client-reply" rows={3} maxLength={800} value={text} onChange={e => setText(e.target.value)} placeholder="Type your response…"/><button className="button primary" disabled={!text.trim()}>Send response <ArrowRight size={17}/></button></form> :
      <><Feedback good={correct >= 2} title={`Debrief: ${correct} of 3 skills demonstrated`} hint={stage.rubric[log.findIndex(line => !line.good)]?.[2] ?? 'Keep the scope and success criteria visible in your follow-up.'} points={correct * 15}/><button className="button secondary" onClick={() => setLog([])}>Try again</button></>}
  </div>
}

export function Architect({ stage, index, record }: Base) {
  const [slots, setSlots] = useState<string[]>(['', '', ''])
  const [selected, setSelected] = useState('')
  const [result, setResult] = useState<number | null>(null)
  const bank = [stage.pipeline[1], stage.distractor, stage.pipeline[2], stage.pipeline[0]]
  function place(value: string, target: number) {
    if (!bank.includes(value)) return
    setSlots(slots.map((slot, i) => i === target ? value : slot === value ? '' : slot))
    setSelected('')
    setResult(null)
  }
  function check() {
    const score = slots.filter((slot, i) => slot === stage.pipeline[i]).length
    setResult(score)
    record(`architecture-${index}`, score === 3 ? 30 : 0, [score, 3])
  }
  return <div className="activity"><div className="toolbar"><strong><GitFork size={18}/> Component bank</strong>{xp(30)}</div><p className="muted">Drag a component into a slot, or select a component and then a slot. One component is a distractor.</p>
    <div className="bank">{bank.map(value => <button key={value} draggable onDragStart={e => e.dataTransfer.setData('text/plain', value)} className={`component ${selected === value ? 'selected' : ''}`} aria-pressed={selected === value} onClick={() => setSelected(selected === value ? '' : value)}>{value}</button>)}</div>
    <div className="slots">{slots.map((slot, i) => <button key={i} className={`slot ${result !== null ? slot === stage.pipeline[i] ? 'good' : 'retry' : ''}`} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); place(e.dataTransfer.getData('text/plain'), i) }} onClick={() => selected ? place(selected, i) : slot && setSelected(slot)}><small>{['01 · Input', '02 · Process', '03 · Outcome'][i]}</small>{slot || 'Place component'}</button>)}</div>
    {result !== null && <Feedback good={result === 3} title={`${result} of 3 in the right place`} hint={result === 3 ? 'The sequence connects the input to a useful outcome.' : `Start with “${stage.pipeline[0]}” and follow the flow of work.`} points={30}/>}
    <div className="controls"><button className="button primary" disabled={slots.some(slot => !slot) || result !== null} onClick={check}>Check architecture <Check size={18}/></button><button className="button secondary" onClick={() => { setSlots(['', '', '']); setSelected(''); setResult(null) }}>Clear</button></div>
  </div>
}

export function Boss({ stage, index, record, cleared }: Base & { cleared: boolean }) {
  const [picked, setPicked] = useState<number | null>(null)
  const [alreadyCleared] = useState(cleared)
  const [question, options, answer, hint] = stage.boss
  function choose(i: number) {
    setPicked(i)
    record(`boss-${index}`, i === answer ? 65 : 0, [Number(i === answer), 1])
  }
  return <div className="activity"><div className="toolbar"><strong><ShieldAlert size={18}/> Escalation simulation</strong>{xp(65)}</div><h2>{question}</h2><Choices options={options} picked={picked} answer={answer} onPick={choose}/>{picked !== null && <><Feedback good={picked === answer} title={picked === answer ? alreadyCleared ? 'Escalation resolved' : `Badge unlocked: ${stage.badge}` : 'The client needs a different response'} hint={hint} points={65}/>{picked === answer ? <a href="#/map" className="button primary"><Sparkles size={18}/> Back to the map</a> : <button className="button secondary" onClick={() => setPicked(null)}>Try again</button>}</>}</div>
}
