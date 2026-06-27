import { useMemo, useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, LineChart, Line,
} from 'recharts'
import { Clock3, CheckCircle2, BookOpen, CalendarCheck, Flame } from 'lucide-react'
import { useProfile } from '../lib/ProfileContext.jsx'
import { computeStats } from '../lib/stats.js'
import { formatDuration } from '../lib/helpers.js'
import './statistics.css'

const RANGES = [
  { id: 7, label: '7 dias' }, { id: 30, label: '30 dias' }, { id: 90, label: '90 dias' },
  { id: 180, label: '180 dias' }, { id: 360, label: '360 dias' },
]

export default function Statistics() {
  const { logs, cycles, settings } = useProfile()
  const [range, setRange] = useState(30)

  const stats = useMemo(() => {
    const to = new Date()
    const from = new Date()
    from.setDate(from.getDate() - (range - 1))
    return computeStats(logs, cycles, settings, from, to)
  }, [logs, cycles, settings, range])

  const hasData = stats.totalSessions > 0
  // Espaçamento dos rótulos do eixo X conforme o período (evita poluir em 180/360 dias).
  const tickInterval = range > 90 ? Math.floor(range / 12) : range > 30 ? 6 : range > 7 ? 2 : 0

  // série acumulada (evolução)
  let acc = 0
  const evolution = stats.perDay.map((d) => { acc += d.hours; return { label: d.label, horas: +acc.toFixed(2) } })

  const cards = [
    { ic: Clock3, color: '#6246ea', value: formatDuration(stats.totalSeconds), label: 'Tempo estudado' },
    { ic: CheckCircle2, color: '#22c55e', value: stats.totalSessions, label: 'Sessões concluídas' },
    { ic: BookOpen, color: '#3b82f6', value: stats.subjectsStudied, label: 'Matérias estudadas' },
    { ic: CalendarCheck, color: '#f97316', value: stats.daysStudied, label: 'Dias com estudo' },
    { ic: Flame, color: '#ec4899', value: `${stats.streak} ${stats.streak === 1 ? 'dia' : 'dias'}`, label: 'Sequência atual' },
  ]

  return (
    <div>
      <div className="page-head row between" style={{ alignItems: 'flex-start' }}>
        <div><h1>Estatísticas</h1><p>Veja sua evolução e entenda seus hábitos de estudo.</p></div>
        <div className="stats-range">
          {RANGES.map((r) => (
            <button key={r.id} className={range === r.id ? 'sel' : ''} onClick={() => setRange(r.id)}>{r.label}</button>
          ))}
        </div>
      </div>

      {!hasData ? (
        <div className="card card-pad empty">
          <div className="empty-ic"><Clock3 size={32} /></div>
          <h3>Ainda não há dados neste período</h3>
          <p>Registre algumas sessões em "Executar ciclo" para ver suas estatísticas aqui.</p>
        </div>
      ) : (
        <>
          <div className="stat-cards">
            {cards.map((c, i) => (
              <div key={i} className="card stat-card">
                <div className="sc-ic" style={{ background: c.color + '1a', color: c.color }}><c.ic size={20} /></div>
                <div className="sc-value">{c.value}</div>
                <div className="sc-label">{c.label}</div>
              </div>
            ))}
          </div>

          <div className="stats-grid">
            <div className="card chart-card">
              <h3>Tempo estudado por dia</h3>
              <p className="ch-sub">Tempo de estudo (em minutos) nos últimos {range} dias.</p>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={stats.perDay} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9a98ad' }} interval={tickInterval} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#9a98ad' }} axisLine={false} tickLine={false} width={42}
                    tickFormatter={(v) => (v >= 60 ? +(v / 60).toFixed(1) + 'h' : v + 'm')} />
                  <Tooltip
                    cursor={{ fill: 'rgba(98,70,234,.06)' }}
                    contentStyle={{ borderRadius: 12, border: '1px solid #ebe9f4', fontSize: 13 }}
                    formatter={(v) => [formatDuration(Math.round(v * 60)), 'Estudado']}
                    labelFormatter={(l) => `Dia ${l}`}
                  />
                  <Bar dataKey="minutes" fill="#6246ea" radius={[5, 5, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card chart-card">
              <h3>Tempo por ciclo</h3>
              <p className="ch-sub">Distribuição do tempo entre seus ciclos.</p>
              {stats.cycleBreakdown.length === 0 ? (
                <div className="chart-empty">Sem dados</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={stats.cycleBreakdown} dataKey="seconds" nameKey="name" cx="50%" cy="50%" innerRadius={56} outerRadius={84} paddingAngle={2}>
                        {stats.cycleBreakdown.map((c) => <Cell key={c.cycleId} fill={c.color} />)}
                      </Pie>
                      <Tooltip
                        contentStyle={{ borderRadius: 12, border: '1px solid #ebe9f4', fontSize: 13 }}
                        formatter={(v, n) => [formatDuration(v), n]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="donut-legend">
                    {stats.cycleBreakdown.map((c) => (
                      <div key={c.cycleId} className="dl-row">
                        <span className="dot" style={{ background: c.color }} />
                        <span className="dl-name">{c.name}</span>
                        <span className="dl-val">{formatDuration(c.seconds)}</span>
                        <span className="dl-pct">{c.pct}%</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="card chart-card">
              <h3>Evolução acumulada</h3>
              <p className="ch-sub">Total de horas estudadas ao longo do período.</p>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={evolution} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9a98ad' }} interval={tickInterval} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#9a98ad' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #ebe9f4', fontSize: 13 }}
                    formatter={(v) => [`${v}h`, 'Acumulado']} labelFormatter={(l) => `Dia ${l}`}
                  />
                  <Line type="monotone" dataKey="horas" stroke="#22c55e" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="card chart-card">
              <h3>Matérias mais estudadas</h3>
              <p className="ch-sub">Onde seu tempo foi investido.</p>
              <div className="top-subj">
                {stats.topSubjects.slice(0, 6).map((s) => (
                  <div key={s.name} className="ts-row">
                    <div className="ts-head">
                      <strong>{s.name}</strong>
                      <span className="muted">{formatDuration(s.seconds)}</span>
                    </div>
                    <div className="ts-bar">
                      <span style={{ width: (s.seconds / stats.maxSubjectSec) * 100 + '%', background: s.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
