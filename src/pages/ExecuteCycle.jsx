import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Clock, Check, Play, Pause, RotateCcw, SkipForward, CheckCircle2,
  Volume2, Coffee, BookOpen, ChevronDown, PlayCircle, Square,
  MoreVertical, NotebookPen, Pencil,
} from 'lucide-react'
import { useProfile } from '../lib/ProfileContext.jsx'
import { dailyTotals, roundState } from '../lib/stats.js'
import { useAmbientNoise } from '../lib/useAmbientNoise.js'
import {
  dateKey, weekdayKeyFromDate, formatClock, formatDuration, formatMinutes,
  AMBIENT_SOUNDS, reorderOnComplete,
} from '../lib/helpers.js'
import Icon from '../components/Icon.jsx'
import './execute.css'

const PRESETS = [
  { id: 'p1', study: 25, brk: 5, label: 'Foco curto' },
  { id: 'p2', study: 50, brk: 10, label: 'Foco padrão' },
  { id: 'p3', study: 90, brk: 20, label: 'Foco longo' },
]

// ícone (lucide) de cada som ambiente
const SOUND_ICON = { branco: 'AudioWaveform', cinza: 'Cloud', marrom: 'Waves', chuva: 'CloudRain' }

// horários reais do plano do dia (a partir do início configurado + intervalo)
function planTimes(count, durMin, startHHMM, gapMin) {
  const [h, m] = String(startHHMM || '08:00').split(':').map((n) => parseInt(n, 10) || 0)
  let mins = h * 60 + m
  const gap = Number.isFinite(gapMin) ? gapMin : 10
  const times = []
  for (let i = 0; i < count; i++) {
    times.push(`${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`)
    mins += durMin + gap
  }
  return times
}

export default function ExecuteCycle() {
  const { cycles, logs, settings, notes, addLog, saveSubjectNote, saveCycle } = useProfile()
  const navigate = useNavigate()

  const [cycleId, setCycleId] = useState(cycles[0]?.id ?? null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const cycle = cycles.find((c) => c.id === cycleId) || cycles[0] || null

  // relógio (também serve de "tique" para o cronômetro, que conta por timestamp)
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    // ao voltar o foco/visibilidade, recalcula na hora (cobre segundo plano)
    const bump = () => setNow(new Date())
    document.addEventListener('visibilitychange', bump)
    window.addEventListener('focus', bump)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', bump)
      window.removeEventListener('focus', bump)
    }
  }, [])
  const nowMs = now.getTime()

  // som ambiente
  const [soundOn, setSoundOn] = useState(false)
  const [sound, setSound] = useState(settings?.ambientSound ?? 'branco')
  const [volume, setVolume] = useState(settings?.ambientVolume ?? 60)

  // ----------------------- cronômetro pomodoro (por timestamp) -----------------
  const [presetIdx, setPresetIdx] = useState(1)
  const preset = PRESETS[presetIdx]
  const [mode, setMode] = useState('study')                 // 'study' | 'break'
  const [running, setRunning] = useState(false)
  const [endAt, setEndAt] = useState(0)                     // ms: fim da fase (quando rodando)
  const [pausedLeft, setPausedLeft] = useState(PRESETS[1].study * 60) // seg restantes parado
  const [pomoCount, setPomoCount] = useState(0)
  const [skipOffset, setSkipOffset] = useState(0)           // navegação dentro da rodada

  const studyAccumRef = useRef(0)   // seg de estudo já commitados na sessão
  const studyStartRef = useRef(0)   // ms do início do trecho de estudo correndo (0 = não)
  const processedRef = useRef(0)    // fronteira de fase já processada (evita duplicar)
  const audioCtxRef = useRef(null)
  const notifReqRef = useRef(false)

  // som só durante o estudo, se a config pedir
  const soundActive = soundOn && (settings?.pauseReminder ? mode === 'study' : true)
  useAmbientNoise(sound, soundActive, volume)

  // --------- dados do ciclo / rodada atual ----------
  const todayKey = dateKey(now)
  const cycleLogs = useMemo(() => logs.filter((l) => l.cycleId === cycle?.id && !l.skipped), [logs, cycle])
  const order = cycle?.order ?? []
  const roundLen = order.length
  // estado da rodada robusto a edições do ciclo (usa campos salvos quando existem)
  const { totalDone, base, completedRounds: roundsDone, posInRound } = roundState(cycle, logs)
  const roundLogs = cycleLogs.slice(base)                    // logs só da rodada atual
  const completedToday = cycleLogs.filter((l) => l.date === todayKey).length
  const subjectById = (sid) => cycle?.subjects.find((s) => s.id === sid)

  const weekdayKey = weekdayKeyFromDate(now)
  const N = settings?.sessionsPerDay?.[weekdayKey] || 4
  const durMin = settings?.defaultSessionMinutes || 50

  const dayStart = Math.max(0, posInRound - completedToday)
  const planWindow = Math.max(N, completedToday)
  const planIdx = []
  for (let i = dayStart; i < Math.min(roundLen, dayStart + planWindow); i++) planIdx.push(i)
  const times = planTimes(planIdx.length, durMin, settings?.dayStartTime, settings?.sessionGapMinutes)

  const currentIdx = posInRound + skipOffset
  const currentSubject = order[currentIdx] ? subjectById(order[currentIdx]) : null
  const canRun = !!currentSubject

  // --------- progresso do dia POR TEMPO (não por sessões apertadas) ----------
  const studiedTodaySec = dailyTotals(logs)[todayKey]?.seconds ?? 0
  const studiedTodayMin = studiedTodaySec / 60
  const subjectsTodayCount = new Set(
    logs.filter((l) => l.date === todayKey && !l.skipped).map((l) => l.subjectName),
  ).size
  const goalMin = settings?.dailyGoals?.[weekdayKey] ?? 0
  const remainingSec = Math.max(0, goalMin * 60 - studiedTodaySec)
  const dayPct = goalMin > 0
    ? Math.min(100, Math.round((studiedTodayMin / goalMin) * 100))
    : (studiedTodaySec > 0 ? 100 : 0)

  // --------- cronômetro: valores derivados do relógio ----------
  const phaseTotal = (mode === 'study' ? preset.study : preset.brk) * 60
  const secondsLeft = running ? Math.max(0, Math.round((endAt - nowMs) / 1000)) : pausedLeft
  function studySeconds(atMs) {
    let s = studyAccumRef.current
    if (running && mode === 'study' && studyStartRef.current) {
      s += Math.max(0, (Math.min(atMs, endAt) - studyStartRef.current) / 1000)
    }
    return s
  }
  const sessionElapsed = Math.round(studySeconds(nowMs))

  // --------- observações da matéria atual ----------
  const savedNote = notes?.[cycle?.id]?.[currentSubject?.id]?.text || ''
  const [editingNote, setEditingNote] = useState(false)
  const [noteDraft, setNoteDraft] = useState('')
  useEffect(() => {
    setNoteDraft(savedNote)
    setEditingNote(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSubject?.id, cycle?.id])

  // --------- áudio / notificação ----------
  function getAudioCtx() {
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (Ctx) audioCtxRef.current = new Ctx()
    }
    const ctx = audioCtxRef.current
    if (ctx && ctx.state === 'suspended') ctx.resume()
    return ctx
  }
  function chime() {
    try {
      const ctx = getAudioCtx()
      if (!ctx) return
      const play = () => {
        const t0 = ctx.currentTime + 0.03
        ;[880, 1320, 1760].forEach((f, i) => {
          const osc = ctx.createOscillator()
          const g = ctx.createGain()
          osc.type = 'sine'; osc.frequency.value = f
          const peak = 0.35 / (i + 1)
          g.gain.setValueAtTime(0.0001, t0)
          g.gain.exponentialRampToValueAtTime(peak, t0 + 0.015)
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8)
          osc.connect(g).connect(ctx.destination)
          osc.start(t0); osc.stop(t0 + 1.9)
        })
      }
      // se o contexto foi suspenso (volta do segundo plano), toca só após retomar
      if (ctx.state === 'suspended') ctx.resume().then(play).catch(play)
      else play()
    } catch { /* ignore */ }
  }
  function ensureNotifyPermission() {
    if (notifReqRef.current) return
    notifReqRef.current = true
    try {
      if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission()
    } catch { /* ignore */ }
  }
  function notify(title, body) {
    try {
      if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body })
    } catch { /* ignore */ }
  }

  // --------- ações do cronômetro ----------
  function startResume() {
    if (!canRun) return
    ensureNotifyPermission()
    getAudioCtx() // "destrava" o áudio com o gesto do usuário
    const t = Date.now()
    if (mode === 'study') studyStartRef.current = t
    setEndAt(t + pausedLeft * 1000)
    setRunning(true)
  }
  function pauseTimer() {
    const t = Date.now()
    if (mode === 'study' && studyStartRef.current) {
      studyAccumRef.current += Math.max(0, (Math.min(t, endAt) - studyStartRef.current) / 1000)
      studyStartRef.current = 0
    }
    setPausedLeft(Math.max(0, Math.round((endAt - t) / 1000)))
    setRunning(false)
  }
  function toggleRun() { running ? pauseTimer() : startResume() }

  function resetTimer() {
    setRunning(false); setMode('study')
    setPausedLeft(preset.study * 60); setEndAt(0)
    studyAccumRef.current = 0; studyStartRef.current = 0
    setPomoCount(0)
  }
  function selectPreset(i) {
    setPresetIdx(i); setRunning(false); setMode('study')
    setPausedLeft(PRESETS[i].study * 60); setEndAt(0)
    studyAccumRef.current = 0; studyStartRef.current = 0
    setPomoCount(0)
  }
  function restartPhase() {
    if (running && mode === 'study' && studyStartRef.current) {
      studyAccumRef.current += Math.max(0, (Math.min(Date.now(), endAt) - studyStartRef.current) / 1000)
    }
    studyStartRef.current = 0
    setRunning(false)
    setPausedLeft((mode === 'study' ? preset.study : preset.brk) * 60)
    setEndAt(0)
  }

  // escolher diretamente qual matéria começar (ajusta o plano na hora)
  function selectSubject(subjId) {
    let target = -1
    for (let i = posInRound; i < roundLen; i++) { if (order[i] === subjId) { target = i; break } }
    if (target < 0) for (let i = 0; i < roundLen; i++) { if (order[i] === subjId) { target = i; break } }
    if (target >= 0) { setSkipOffset(target - posInRound); resetTimer() }
    setMenuOpen(false)
  }
  function pular() {
    if (currentIdx + 1 < roundLen) setSkipOffset((o) => o + 1)
    resetTimer(); setMenuOpen(false)
  }

  // registra a sessão concluída e avança o plano (sem mexer no cronômetro)
  function logAndAdvance(durSec) {
    if (!currentSubject) return
    saveSubjectNote(cycle.id, currentSubject.id, noteDraft)
    addLog({
      cycleId: cycle.id, subjectId: currentSubject.id, subjectName: currentSubject.name,
      color: currentSubject.color, date: todayKey, durationSec: Math.round(durSec), skipped: false,
    })
    const next = { ...cycle }
    let changed = false
    const reordered = reorderOnComplete(order, currentIdx, posInRound)
    if (reordered !== order) { next.order = reordered; changed = true }
    // grava/atualiza os marcadores de rodada (compat. com ciclos antigos)
    if (next.roundBaseLogs !== base || next.completedRounds !== roundsDone) {
      next.roundBaseLogs = base; next.completedRounds = roundsDone; changed = true
    }
    // completou a rodada? começa a próxima (assim o ciclo "reinicia sozinho")
    if (roundLen > 0 && (totalDone + 1 - base) >= roundLen) {
      next.roundBaseLogs = totalDone + 1; next.completedRounds = roundsDone + 1; changed = true
    }
    if (changed) saveCycle(next)
  }
  function concluir() {
    if (!currentSubject) return
    logAndAdvance(studySeconds(Date.now()))
    setSkipOffset(0); resetTimer(); setMenuOpen(false); setEditingNote(false)
  }

  function saveNote() {
    if (!cycle || !currentSubject) return
    saveSubjectNote(cycle.id, currentSubject.id, noteDraft)
    setEditingNote(false)
  }

  // --------- fim de fase: estudo -> pausa (auto) -> conclui e PARA no próximo bloco ---------
  useEffect(() => {
    if (!running || !endAt || nowMs < endAt) return
    if (processedRef.current === endAt) return // já tratei esta fronteira
    processedRef.current = endAt
    if (mode === 'study') {
      // estudo terminou: conta o estudo até o fim exato e inicia a pausa sozinho
      if (studyStartRef.current) {
        studyAccumRef.current += Math.max(0, (endAt - studyStartRef.current) / 1000)
        studyStartRef.current = 0
      }
      chime()
      notify('Hora da pausa ☕', `${currentSubject?.name ? currentSubject.name + ' — ' : ''}fim do bloco de estudo.`)
      setMode('break')
      setPausedLeft(preset.brk * 60)
      setEndAt(endAt + preset.brk * 60 * 1000) // minutos -> ms; encadeia com precisão
    } else {
      // pausa terminou: avisa, conclui a sessão e PARA no próximo bloco (sem auto-iniciar)
      chime()
      notify('Pausa encerrada ⏱️', 'Hora de voltar aos estudos.')
      setPomoCount((c) => c + 1)
      logAndAdvance(studyAccumRef.current)
      setSkipOffset(0)
      setRunning(false); setMode('study')
      setPausedLeft(preset.study * 60); setEndAt(0)
      studyAccumRef.current = 0; studyStartRef.current = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowMs, running, endAt, mode, preset])

  if (!cycle) {
    return (
      <div>
        <div className="page-head"><h1>Executar ciclo</h1></div>
        <div className="card card-pad empty" style={{ maxWidth: 620 }}>
          <div className="empty-ic"><PlayCircle size={34} /></div>
          <h3>Nenhum ciclo para executar</h3>
          <p>Crie um ciclo de estudos primeiro para poder iniciar suas sessões.</p>
          <button className="btn btn-primary" onClick={() => navigate('/app/ciclos/novo')}>Criar ciclo de estudos</button>
        </div>
      </div>
    )
  }

  // anel do cronômetro
  const ringPct = phaseTotal > 0 ? secondsLeft / phaseTotal : 0
  const R = 104, C = 2 * Math.PI * R

  return (
    <div onClick={() => { setPickerOpen(false); setMenuOpen(false) }}>
      <div className="exec-top">
        <div>
          <h1>Executar ciclo</h1>
          <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
            <button className="exec-cycle-pick" onClick={() => setPickerOpen((o) => !o)}>
              <Icon name={cycle.icon} size={17} /> {cycle.name} <ChevronDown size={16} />
            </button>
            {pickerOpen && (
              <div className="cc-menu-pop" style={{ position: 'absolute', top: 32, left: 0, minWidth: 220 }}>
                {cycles.map((c) => (
                  <button key={c.id} onClick={() => { setCycleId(c.id); setPickerOpen(false); resetTimer(); setSkipOffset(0) }}>
                    <Icon name={c.icon} size={15} /> {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="exec-clock">
          <div className="ec-time"><Clock size={22} color="var(--primary)" /> {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
          <div className="ec-date">{now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</div>
        </div>
      </div>

      {/* progresso do dia (por tempo estudado / meta de tempo) */}
      <div className="card exec-progress">
        <div className="ep-main">
          <div className="ep-title">Progresso do dia</div>
          <div className="ep-sub">
            {goalMin <= 0
              ? 'Sem meta de tempo definida para hoje.'
              : studiedTodayMin >= goalMin
                ? 'Você bateu sua meta de tempo de hoje! 🎉'
                : `Faltam ${formatDuration(remainingSec)} de estudo para sua meta de hoje.`}
          </div>
          <div className="ep-bar">
            <div className="progress"><span style={{ width: dayPct + '%' }} /></div>
            <span className="ep-pct">{dayPct}%</span>
          </div>
        </div>
        <div className="exec-stat"><strong>{formatDuration(studiedTodaySec)}</strong><small>tempo estudado</small></div>
        <div className="exec-stat"><strong>{completedToday}/{N}</strong><small>sessões</small></div>
        <div className="exec-stat"><strong>{subjectsTodayCount}</strong><small>matérias</small></div>
      </div>

      <div className="exec-grid">
        {/* matérias do ciclo — clique para começar por ela (contagem da rodada atual) */}
        <div className="card card-pad matlist">
          <div className="ml-head">Matérias do ciclo</div>
          <div className="ml-sub">Toque em uma matéria para começar por ela.</div>
          {cycle.subjects.map((s) => {
            const doneCount = roundLogs.filter((l) => l.subjectId === s.id && !l.skipped).length
            const isCur = currentSubject?.id === s.id
            return (
              <button key={s.id} className={'mat-row' + (isCur ? ' cur' : '')} onClick={() => selectSubject(s.id)}>
                <span className="mat-bar" style={{ background: s.color }} />
                <span className="mat-info">
                  <strong>{s.name}</strong>
                  <small>{doneCount}/{s.sessions} sessões</small>
                </span>
                <span className={'mat-check' + (doneCount >= s.sessions ? ' on' : '')}>
                  {doneCount >= s.sessions && <Check size={14} />}
                </span>
              </button>
            )
          })}
        </div>

        {/* sessão atual + cronômetro */}
        <div className="card card-pad">
          <div className="sess-head">
            <div>
              <div className="sh-now">SESSÃO ATUAL{roundsDone > 0 ? ` · RODADA ${roundsDone + 1}` : ''}</div>
              <h2><span className="dot" style={{ background: currentSubject?.color, width: 12, height: 12 }} /> {currentSubject?.name || '—'}</h2>
              <div className="sh-sub">{mode === 'study' ? 'Hora de focar nos estudos.' : 'Faça uma pausa, você merece.'}</div>
            </div>

            {/* menu de três pontos: concluir/pular ficam aqui, sem incentivar o atalho */}
            <div className="cc-menu" onClick={(e) => e.stopPropagation()}>
              <button className="cc-menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Mais opções">
                <MoreVertical size={20} />
              </button>
              {menuOpen && (
                <div className="cc-menu-pop">
                  <button disabled={!canRun} onClick={concluir}>
                    <CheckCircle2 size={15} /> Concluir sessão{sessionElapsed > 0 ? ` (${formatDuration(sessionElapsed)})` : ''}
                  </button>
                  <button disabled={!canRun} onClick={pular}>
                    <SkipForward size={15} /> Pular sessão
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="timer-wrap">
            <div className="timer-ring">
              <svg width="240" height="240">
                <circle cx="120" cy="120" r={R} fill="none" stroke="var(--border)" strokeWidth="14" />
                <circle
                  cx="120" cy="120" r={R} fill="none"
                  stroke={mode === 'study' ? 'var(--primary)' : 'var(--met)'}
                  strokeWidth="14" strokeLinecap="round"
                  strokeDasharray={C} strokeDashoffset={C * (1 - ringPct)}
                  style={{ transition: 'stroke-dashoffset 1s linear' }}
                />
              </svg>
              <div className="timer-center">
                <span className="tc-label">
                  {mode === 'study' ? <><BookOpen size={15} /> Estudo</> : <><Coffee size={15} /> Pausa</>}
                </span>
                <span className="tc-time">{formatClock(secondsLeft)}</span>
                <span className="tc-total">de {mode === 'study' ? preset.study : preset.brk}min</span>
              </div>
            </div>

            <div className="pomo-opts">
              {PRESETS.map((p, i) => (
                <button key={p.id} className={'pomo-opt' + (presetIdx === i ? ' sel' : '')} onClick={() => selectPreset(i)}>
                  <span className="radio" />
                  <span>
                    <strong>{p.study} / {p.brk} min</strong>
                    <small>{p.label}</small>
                  </span>
                </button>
              ))}
              <div className="pomo-cycle">Ciclos pomodoro concluídos: <strong>{pomoCount}</strong></div>
            </div>
          </div>

          <div className="timer-controls">
            <button className="btn btn-primary btn-lg" onClick={toggleRun} disabled={!canRun}>
              {running ? <><Pause size={18} /> Pausar</> : <><Play size={18} /> {secondsLeft < phaseTotal ? 'Retomar' : 'Iniciar'}</>}
            </button>
            <button className="btn btn-outline" onClick={restartPhase}><RotateCcw size={17} /> Reiniciar fase</button>
            <button className="btn btn-outline" onClick={resetTimer}><Square size={16} /> Zerar</button>
          </div>

          {/* sons ambientes */}
          <div className="sounds">
            <div className="s-title"><Volume2 size={16} /> Sons ambientes</div>
            <div className="sound-grid">
              {AMBIENT_SOUNDS.map((s) => (
                <button
                  key={s.id}
                  className={'sound-btn' + (soundOn && sound === s.id ? ' sel' : '')}
                  onClick={() => { if (sound === s.id && soundOn) setSoundOn(false); else { setSound(s.id); setSoundOn(true) } }}
                >
                  <Icon name={SOUND_ICON[s.id] || 'Volume2'} size={18} /> {s.label}
                </button>
              ))}
            </div>
            <div className="sound-vol">
              <Volume2 size={15} />
              <input type="range" min={0} max={100} value={volume} onChange={(e) => setVolume(+e.target.value)} />
              <span style={{ width: 34, textAlign: 'right' }}>{volume}%</span>
            </div>
          </div>
        </div>

        {/* plano do dia + observações */}
        <div>
          <div className="card card-pad plan">
            <div className="pl-head">Plano do dia</div>
            <div className="pl-sub">{planIdx.length} sessões planejadas{roundsDone > 0 ? ` · rodada ${roundsDone + 1}` : ''}</div>
            {planIdx.map((idx, k) => {
              const s = subjectById(order[idx])
              if (!s) return null
              const status = idx < posInRound ? 'done' : idx === currentIdx ? 'current' : 'pending'
              return (
                <div key={idx} className={'plan-row' + (status === 'current' ? ' cur' : '')}>
                  <span className="pr-time">{times[k]}</span>
                  <span className="pr-bar" style={{ background: s.color }} />
                  <span className="pr-name">
                    {s.name}
                    {status === 'current' && <small>Em andamento</small>}
                  </span>
                  <span className="pr-dur">{durMin}min</span>
                  <span className="pr-stat">
                    <span className={'plan-check' + (status === 'done' ? ' on' : '')}>
                      {status === 'done' && <Check size={13} />}
                    </span>
                  </span>
                </div>
              )
            })}
          </div>

          <div className="card day-remaining">
            <div className="dr-label">Tempo restante para a meta de hoje</div>
            <div className="dr-value">{remainingSec > 0 ? formatDuration(remainingSec) : 'Meta batida! 🎯'}</div>
            <div className="progress">
              <span style={{ width: (goalMin > 0 ? Math.min(100, (studiedTodaySec / 60 / goalMin) * 100) : 0) + '%' }} />
            </div>
            <div className="dr-meta">
              <span>Estudado: {formatDuration(studiedTodaySec)}</span>
              <span>Meta: {goalMin > 0 ? formatMinutes(goalMin) : '—'}</span>
            </div>
          </div>

          {/* observações da matéria atual */}
          <div className="card card-pad obs-card">
            <div className="obs-head">
              <div className="obs-title"><NotebookPen size={16} /> Observações</div>
              {currentSubject && !editingNote && (
                <button className="obs-edit" onClick={() => setEditingNote(true)}><Pencil size={14} /> Editar</button>
              )}
            </div>
            <div className="obs-subject">{currentSubject ? currentSubject.name : '—'}</div>
            {editingNote ? (
              <>
                <textarea
                  className="obs-area" rows={4} value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Onde você parou? Ex.: parei na questão 12; revisar fórmulas de cinemática."
                />
                <div className="row gap-8" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
                  <button className="btn btn-ghost" onClick={() => { setNoteDraft(savedNote); setEditingNote(false) }}>Cancelar</button>
                  <button className="btn btn-primary" onClick={saveNote}>Salvar</button>
                </div>
              </>
            ) : (
              <p className={'obs-text' + (savedNote ? '' : ' empty')}>
                {savedNote || 'Nenhuma observação salva para esta matéria ainda.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
