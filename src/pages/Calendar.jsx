import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Trash2, PartyPopper } from 'lucide-react'
import { useProfile } from '../lib/ProfileContext.jsx'
import { dailyTotals, goalStatus } from '../lib/stats.js'
import { dateKey, formatDuration } from '../lib/helpers.js'
import { holidaysForYear, holidayName } from '../lib/holidays.js'
import Modal, { ConfirmDialog } from '../components/Modal.jsx'
import NumberField from '../components/NumberField.jsx'
import './calendar.css'

const DOW = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

const STATUS_COLOR = { met: 'var(--met)', partial: 'var(--partial)', missed: 'var(--missed)', none: 'transparent' }

export default function Calendar() {
  const { logs, settings, updateLog, deleteLog } = useProfile()
  const [ref, setRef] = useState(() => { const d = new Date(); d.setDate(1); return d })
  const [selected, setSelected] = useState(dateKey(new Date()))
  const [editing, setEditing] = useState(null)   // log sendo editado
  const [editMin, setEditMin] = useState(0)
  const [deleting, setDeleting] = useState(null)  // log a apagar

  const totals = useMemo(() => dailyTotals(logs), [logs])
  const showHours = settings?.showHoursInCalendar !== false
  const showHolidays = settings?.showHolidays !== false

  const year = ref.getFullYear()
  const month = ref.getMonth()
  const firstDow = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const todayKey = dateKey(new Date())
  const holidays = useMemo(() => (showHolidays ? holidaysForYear(year) : {}), [year, showHolidays])

  const cells = []
  for (let i = 0; i < firstDow; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  // resumo do mês
  let monthSec = 0, monthDays = 0, bestSec = 0, bestKey = null
  for (let d = 1; d <= daysInMonth; d++) {
    const k = dateKey(new Date(year, month, d))
    const t = totals[k]
    if (t && t.seconds > 0) {
      monthSec += t.seconds; monthDays++
      if (t.seconds > bestSec) { bestSec = t.seconds; bestKey = k }
    }
  }

  const selDayLogs = logs.filter((l) => l.date === selected && !l.skipped)
  const selDate = new Date(selected + 'T00:00:00')
  const selHoliday = showHolidays ? holidayName(selected) : null

  function shift(delta) { const d = new Date(ref); d.setMonth(d.getMonth() + delta); setRef(d) }
  function goToday() { const d = new Date(); d.setDate(1); setRef(d); setSelected(todayKey) }

  function openEdit(log) { setEditing(log); setEditMin(Math.max(0, Math.round(log.durationSec / 60))) }
  function saveEdit() {
    if (editing) updateLog(editing.id, { durationSec: Math.max(0, editMin) * 60 })
    setEditing(null)
  }
  function confirmDelete() {
    if (deleting) deleteLog(deleting.id)
    setDeleting(null)
  }

  return (
    <div>
      <div className="page-head"><h1>Calendário</h1><p>Acompanhe seu histórico de estudos dia a dia.</p></div>

      <div className="cal-layout">
        <div className="card card-pad">
          <div className="cal-head">
            <h2>{MONTHS[month]} {year}</h2>
            <div className="cal-nav">
              <button className="cal-today-btn" onClick={goToday}>Hoje</button>
              <button onClick={() => shift(-1)}><ChevronLeft size={18} /></button>
              <button onClick={() => shift(1)}><ChevronRight size={18} /></button>
            </div>
          </div>

          <div className="cal-grid">
            {DOW.map((d) => <div key={d} className="cal-dow">{d}</div>)}
            {cells.map((d, i) => {
              if (d == null) return <div key={'b' + i} className="cal-cell blank" />
              const k = dateKey(new Date(year, month, d))
              const t = totals[k]
              const sec = t?.seconds ?? 0
              const status = goalStatus(k, sec, settings)
              const hol = holidays[k]
              return (
                <div
                  key={k}
                  className={'cal-cell' + (k === todayKey ? ' today' : '') + (k === selected ? ' sel' : '') + (hol ? ' holiday' : '')}
                  onClick={() => setSelected(k)}
                  title={hol || undefined}
                >
                  <span className="cal-num">{d}</span>
                  {hol && <span className="cal-holiday" title={hol} />}
                  {sec > 0 && showHours && <span className="cal-hours" style={{ color: STATUS_COLOR[status] }}>{formatDuration(sec)}</span>}
                  {sec > 0 && <span className="cal-statusbar" style={{ background: STATUS_COLOR[status] }} />}
                </div>
              )
            })}
          </div>

          <div className="legend">
            <span className="lg"><span className="dot" style={{ background: 'var(--met)' }} /> Meta atingida</span>
            <span className="lg"><span className="dot" style={{ background: 'var(--partial)' }} /> Meta parcial</span>
            <span className="lg"><span className="dot" style={{ background: 'var(--missed)' }} /> Meta não atingida</span>
            <span className="lg"><span className="dot" style={{ background: 'var(--none)' }} /> Sem estudos</span>
            {showHolidays && <span className="lg"><span className="dot hol" /> Feriado</span>}
          </div>
        </div>

        <div className="cal-side">
          <div className="card cs-card">
            <h3>Resumo do mês</h3>
            <div style={{ marginTop: 10 }}>
              <div className="cs-stat"><span className="muted">Tempo total</span><span>{formatDuration(monthSec)}</span></div>
              <div className="cs-stat"><span className="muted">Dias estudados</span><span>{monthDays}</span></div>
              <div className="cs-stat"><span className="muted">Média por dia ativo</span><span>{formatDuration(monthDays ? monthSec / monthDays : 0)}</span></div>
              <div className="cs-stat"><span className="muted">Melhor dia</span><span>{bestKey ? formatDuration(bestSec) : '—'}</span></div>
            </div>
          </div>

          <div className="card cs-card">
            <h3 style={{ textTransform: 'capitalize' }}>
              {selDate.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            </h3>
            {selHoliday && (
              <div className="cs-holiday"><PartyPopper size={15} /> {selHoliday}</div>
            )}
            <div className="cs-day-sessions">
              {selDayLogs.length === 0
                ? <div className="cs-empty">Nenhuma sessão registrada neste dia.</div>
                : selDayLogs.map((l) => (
                  <div key={l.id} className="cs-session">
                    <span className="dot" style={{ background: l.color }} />
                    <strong>{l.subjectName}</strong>
                    <span className="dur">{formatDuration(l.durationSec)}</span>
                    <span className="cs-actions">
                      <button className="cs-act" title="Editar duração" onClick={() => openEdit(l)}><Pencil size={14} /></button>
                      <button className="cs-act del" title="Apagar sessão" onClick={() => setDeleting(l)}><Trash2 size={14} /></button>
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {editing && (
        <Modal title="Editar sessão" onClose={() => setEditing(null)} width={400}>
          <div className="row" style={{ gap: 10, alignItems: 'center', marginBottom: 16 }}>
            <span className="dot" style={{ background: editing.color }} />
            <strong>{editing.subjectName}</strong>
          </div>
          <label className="field-label">Duração (minutos)</label>
          <NumberField className="field" value={editMin} min={0} onChange={setEditMin} />
          <div className="row gap-12" style={{ justifyContent: 'flex-end', marginTop: 22 }}>
            <button className="btn btn-ghost" onClick={() => setEditing(null)}>Cancelar</button>
            <button className="btn btn-primary" onClick={saveEdit}>Salvar</button>
          </div>
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Apagar sessão"
          message={`Apagar a sessão de "${deleting.subjectName}" (${formatDuration(deleting.durationSec)}) deste dia? Esta ação não pode ser desfeita.`}
          confirmLabel="Apagar" danger
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  )
}
