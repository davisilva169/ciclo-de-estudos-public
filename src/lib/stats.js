// ---------------------------------------------------------------------------
// Funções puras que transformam os logs de estudo nos números mostrados no
// calendário e na tela de estatísticas. Nada aqui acessa storage diretamente:
// recebe logs/ciclos/settings e devolve dados prontos para a UI.
// ---------------------------------------------------------------------------

import { dateKey, weekdayKeyFromDate } from './helpers.js'

// Agrega os logs por dia: { 'YYYY-MM-DD': { seconds, sessions, subjects:Set, byCycle } }
export function dailyTotals(logs) {
  const map = {}
  for (const log of logs) {
    if (log.skipped) continue
    const d = (map[log.date] ||= { seconds: 0, sessions: 0, subjects: new Set(), byCycle: {} })
    d.seconds += log.durationSec
    d.sessions += 1
    d.subjects.add(log.subjectName)
    d.byCycle[log.cycleId] = (d.byCycle[log.cycleId] || 0) + log.durationSec
  }
  return map
}

// Status de um dia comparando o estudado com a meta daquele dia da semana.
// Retorna 'met' | 'partial' | 'missed' | 'none'.
export function goalStatus(dateStr, secondsStudied, settings) {
  const d = new Date(dateStr + 'T00:00:00')
  const goalMin = settings?.dailyGoals?.[weekdayKeyFromDate(d)] ?? 0
  if (secondsStudied <= 0) return 'none'
  if (goalMin <= 0) return 'met'
  const ratio = secondsStudied / 60 / goalMin
  if (ratio >= 1) return 'met'
  if (ratio >= 0.5) return 'partial'
  return 'missed'
}

// Tudo o que a tela de estatísticas precisa, para um intervalo [from, to] (inclusive).
// `from`/`to` são objetos Date.
export function computeStats(logs, cycles, settings, from, to) {
  const fromKey = dateKey(from)
  const toKey = dateKey(to)
  const inRange = logs.filter((l) => !l.skipped && l.date >= fromKey && l.date <= toKey)

  const totals = dailyTotals(inRange)
  const days = Object.keys(totals).sort()

  const totalSeconds = inRange.reduce((s, l) => s + l.durationSec, 0)
  const totalSessions = inRange.length
  const subjectsStudied = new Set(inRange.map((l) => l.subjectName)).size
  const daysStudied = days.length

  // Série diária contínua entre from e to (preenche dias sem registro).
  const perDay = []
  const cursor = new Date(from)
  while (cursor <= to) {
    const k = dateKey(cursor)
    const t = totals[k]
    perDay.push({
      date: k,
      label: String(cursor.getDate()).padStart(2, '0'),
      seconds: t ? t.seconds : 0,
      // minutos com precisão: uma sessão de poucos segundos NÃO some do gráfico.
      minutes: t ? +(t.seconds / 60).toFixed(2) : 0,
      hours: t ? +(t.seconds / 3600).toFixed(4) : 0,
      sessions: t ? t.sessions : 0,
      status: goalStatus(k, t ? t.seconds : 0, settings),
    })
    cursor.setDate(cursor.getDate() + 1)
  }

  // Tempo por ciclo.
  const byCycle = {}
  for (const l of inRange) byCycle[l.cycleId] = (byCycle[l.cycleId] || 0) + l.durationSec
  const cycleBreakdown = Object.entries(byCycle).map(([cycleId, seconds]) => {
    const cyc = cycles.find((c) => c.id === cycleId)
    return {
      cycleId,
      name: cyc ? cyc.name : 'Ciclo removido',
      color: cyc ? cyc.color : '#94a3b8',
      seconds,
      pct: totalSeconds ? Math.round((seconds / totalSeconds) * 100) : 0,
    }
  }).sort((a, b) => b.seconds - a.seconds)

  // Matérias mais estudadas.
  const bySubject = {}
  for (const l of inRange) {
    const s = (bySubject[l.subjectName] ||= { name: l.subjectName, color: l.color, seconds: 0 })
    s.seconds += l.durationSec
  }
  const topSubjects = Object.values(bySubject).sort((a, b) => b.seconds - a.seconds)
  const maxSubjectSec = topSubjects[0]?.seconds || 1

  // Sequência atual de dias estudados (terminando hoje ou no último dia do range).
  const streak = currentStreak(inRange)

  return {
    totalSeconds, totalSessions, subjectsStudied, daysStudied,
    avgDailySeconds: daysStudied ? totalSeconds / daysStudied : 0,
    avgDailySessions: daysStudied ? totalSessions / daysStudied : 0,
    consistency: rangeDays(from, to) ? daysStudied / rangeDays(from, to) : 0,
    perDay, cycleBreakdown, topSubjects, maxSubjectSec, streak,
    rangeDays: rangeDays(from, to),
  }
}

function rangeDays(from, to) {
  return Math.round((to - from) / 86400000) + 1
}

// Sequência de dias consecutivos com pelo menos um registro, contando de trás pra frente.
function currentStreak(logs) {
  const set = new Set(logs.map((l) => l.date))
  if (set.size === 0) return 0
  let streak = 0
  const cursor = new Date()
  // Se hoje ainda não tem registro, começa a contar de ontem.
  if (!set.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  while (set.has(dateKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

// Reconstrói o estado da rodada atual de um ciclo. Usa os campos salvos
// (roundBaseLogs/completedRounds) quando existem; senão cai no modo antigo
// (tamanho de rodada constante). `base` = nº de sessões antes da rodada atual.
export function roundState(cycle, logs) {
  const roundLen = cycle?.order?.length || 0
  const totalDone = logs.filter((l) => l.cycleId === cycle?.id && !l.skipped).length
  let base = cycle?.roundBaseLogs
  let completedRounds = cycle?.completedRounds
  if (!Number.isFinite(base) || !Number.isFinite(completedRounds)) {
    completedRounds = roundLen ? Math.floor(totalDone / roundLen) : 0
    base = roundLen ? totalDone - (totalDone % roundLen) : 0
  }
  base = Math.min(Math.max(0, base), totalDone)
  return { totalDone, base, completedRounds, posInRound: Math.max(0, totalDone - base), roundLen }
}

// Progresso de um ciclo NA RODADA ATUAL (o ciclo se repete ao completar).
// `done`/`total` referem-se à rodada corrente; `rounds` = rodadas já completas.
export function cycleProgress(cycle, logs) {
  const total = cycle.totalSessions || cycle.order?.length || 0
  const { posInRound, completedRounds } = roundState(cycle, logs)
  if (!total) return { done: 0, total: 0, pct: 0, rounds: completedRounds }
  const done = Math.min(posInRound, total)
  return { done, total, pct: Math.min(100, Math.round((done / total) * 100)), rounds: completedRounds }
}
