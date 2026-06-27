import { NavLink, useNavigate } from 'react-router-dom'
import {
  Layers, PlayCircle, CalendarDays, BarChart3, Settings, LogOut, ChevronDown,
} from 'lucide-react'
import { useProfile } from '../lib/ProfileContext.jsx'
import { dailyTotals } from '../lib/stats.js'
import {
  dateKey, weekdayKeyFromDate, formatMinutes, formatDuration, initials, WEEKDAY_LABELS,
} from '../lib/helpers.js'
import './sidebar.css'

const NAV = [
  { to: '/app/ciclos', label: 'Meus ciclos', icon: Layers },
  { to: '/app/executar', label: 'Executar ciclo', icon: PlayCircle },
  { to: '/app/calendario', label: 'Calendário', icon: CalendarDays },
  { to: '/app/estatisticas', label: 'Estatísticas', icon: BarChart3 },
  { to: '/app/configuracoes', label: 'Configurações', icon: Settings },
]

export default function Sidebar() {
  const { profile, logout, logs, settings } = useProfile()
  const navigate = useNavigate()

  // Meta de hoje vs. estudado hoje (mini-card inferior).
  const today = new Date()
  const todayKey = dateKey(today)
  const goalMin = settings?.dailyGoals?.[weekdayKeyFromDate(today)] ?? 0
  const studiedSec = dailyTotals(logs)[todayKey]?.seconds ?? 0
  const pct = goalMin > 0 ? Math.min(100, Math.round((studiedSec / 60 / goalMin) * 100)) : (studiedSec > 0 ? 100 : 0)

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <aside className="sidebar">
      <div className="sb-brand">
        <img src="./logo.png" alt="Ciclo de Estudos" className="sb-logo" />
        <span>Ciclo de Estudos</span>
      </div>

      <button className="sb-profile" onClick={() => navigate('/app/configuracoes')}>
        <span className="sb-avatar">{initials(profile?.name)}</span>
        <span className="sb-profile-info">
          <strong>{profile?.name}</strong>
          <small>Ver perfil</small>
        </span>
        <ChevronDown size={16} />
      </button>

      <nav className="sb-nav">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => 'sb-link' + (isActive ? ' active' : '')}>
            <Icon size={19} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sb-bottom">
        <div className="sb-goal">
          <div className="sb-goal-label">Meta diária</div>
          <div className="sb-goal-day">{WEEKDAY_LABELS[weekdayKeyFromDate(today)]}</div>
          <div className="sb-goal-value">{goalMin > 0 ? formatMinutes(goalMin) : '—'}</div>
          <div className="sb-goal-meta">Estudado: {formatDuration(studiedSec)}</div>
          <div className="progress" style={{ marginTop: 10 }}><span style={{ width: pct + '%' }} /></div>
          <div className="sb-goal-pct">{pct}%</div>
        </div>

        <button className="sb-logout" onClick={handleLogout}>
          <LogOut size={18} /> <span>Sair</span>
        </button>
      </div>
    </aside>
  )
}
