import { describe, it, expect } from 'vitest'
import { dailyTotals, goalStatus, computeStats, cycleProgress, roundState } from '../stats.js'

const mkLog = (over = {}) => ({
  id: Math.random().toString(36).slice(2),
  cycleId: 'c1', subjectId: 's1', subjectName: 'Mecânica', color: '#6246ea',
  date: '2026-05-20', durationSec: 3000, skipped: false, ...over,
})

describe('dailyTotals', () => {
  it('soma segundos e sessões por dia e ignora pulados', () => {
    const totals = dailyTotals([
      mkLog({ date: '2026-05-20', durationSec: 3000 }),
      mkLog({ date: '2026-05-20', durationSec: 600, subjectName: 'EDO' }),
      mkLog({ date: '2026-05-20', durationSec: 9999, skipped: true }), // ignorado
      mkLog({ date: '2026-05-21', durationSec: 1200 }),
    ])
    expect(totals['2026-05-20'].seconds).toBe(3600)
    expect(totals['2026-05-20'].sessions).toBe(2)
    expect(totals['2026-05-20'].subjects.size).toBe(2)
    expect(totals['2026-05-21'].seconds).toBe(1200)
  })
})

describe('goalStatus', () => {
  const settings = { dailyGoals: { mon: 100, tue: 100, wed: 100, thu: 100, fri: 100, sat: 60, sun: 60 } }
  it('classifica met/partial/missed/none', () => {
    // 2026-05-20 é uma quarta-feira (meta 100 min = 6000 s)
    expect(goalStatus('2026-05-20', 0, settings)).toBe('none')
    expect(goalStatus('2026-05-20', 6000, settings)).toBe('met')
    expect(goalStatus('2026-05-20', 3000, settings)).toBe('partial') // 50%
    expect(goalStatus('2026-05-20', 1200, settings)).toBe('missed')   // 20%
  })
  it('sem meta definida, qualquer estudo conta como met', () => {
    expect(goalStatus('2026-05-20', 60, { dailyGoals: { wed: 0 } })).toBe('met')
  })
})

describe('computeStats', () => {
  const cycles = [{ id: 'c1', name: 'Física', color: '#6246ea', totalSessions: 4, order: ['s1', 's2', 's1', 's2'] }]
  const settings = { dailyGoals: {} }

  it('uma sessão curta de 6s NÃO some do gráfico (minutos com precisão)', () => {
    const day = new Date('2026-05-20T12:00:00')
    const logs = [mkLog({ date: '2026-05-20', durationSec: 6 })]
    const stats = computeStats(logs, cycles, settings, day, day)
    const today = stats.perDay.find((d) => d.date === '2026-05-20')
    expect(today.seconds).toBe(6)
    expect(today.minutes).toBeGreaterThan(0)   // 0.10 — antes virava 0 em horas
    expect(today.hours).toBeGreaterThan(0)
  })

  it('agrega totais no intervalo', () => {
    const from = new Date('2026-05-20T12:00:00')
    const to = new Date('2026-05-22T12:00:00')
    const logs = [
      mkLog({ date: '2026-05-20', durationSec: 3000 }),
      mkLog({ date: '2026-05-21', durationSec: 1800, subjectName: 'EDO' }),
      mkLog({ date: '2026-05-19', durationSec: 9999 }), // fora do intervalo
    ]
    const stats = computeStats(logs, cycles, settings, from, to)
    expect(stats.totalSeconds).toBe(4800)
    expect(stats.totalSessions).toBe(2)
    expect(stats.subjectsStudied).toBe(2)
    expect(stats.perDay).toHaveLength(3)
  })
})

describe('cycleProgress', () => {
  it('conta sessões da rodada atual sobre o total, ignorando pulados', () => {
    const cycle = { id: 'c1', totalSessions: 4, order: ['s1', 's2', 's1', 's2'] }
    const logs = [
      mkLog({ cycleId: 'c1' }), mkLog({ cycleId: 'c1' }),
      mkLog({ cycleId: 'c1', skipped: true }),
      mkLog({ cycleId: 'outro' }),
    ]
    expect(cycleProgress(cycle, logs)).toEqual({ done: 2, total: 4, pct: 50, rounds: 0 })
  })

  it('reinicia a contagem quando a rodada se completa (ciclo repete)', () => {
    const cycle = { id: 'c1', totalSessions: 4, order: ['s1', 's2', 's3', 's4'] }
    // 6 sessões = 1 rodada completa (4) + 2 da rodada 2
    const logs = Array.from({ length: 6 }, () => mkLog({ cycleId: 'c1' }))
    expect(cycleProgress(cycle, logs)).toEqual({ done: 2, total: 4, pct: 50, rounds: 1 })
  })
})

describe('roundState', () => {
  it('sem campos salvos, usa rodada de tamanho constante (modo antigo)', () => {
    const cycle = { id: 'c1', order: Array(4).fill('s') }
    const logs = Array.from({ length: 6 }, () => mkLog({ cycleId: 'c1' }))
    const r = roundState(cycle, logs)
    expect(r).toMatchObject({ totalDone: 6, base: 4, completedRounds: 1, posInRound: 2 })
  })

  it('respeita os campos salvos mesmo após o ciclo crescer (edição segura)', () => {
    // cenário do bug: rodada 1 = 20, fez 3 na rodada 2, depois adicionou 1 matéria (order -> 24)
    const cycle = { id: 'c1', order: Array(24).fill('s'), roundBaseLogs: 20, completedRounds: 1 }
    const logs = Array.from({ length: 23 }, () => mkLog({ cycleId: 'c1' }))
    const r = roundState(cycle, logs)
    expect(r).toMatchObject({ totalDone: 23, base: 20, completedRounds: 1, posInRound: 3 })
    // e o progresso do ciclo reflete a rodada 2 em 3/24, não 96%
    expect(cycleProgress(cycle, logs)).toEqual({ done: 3, total: 24, pct: 13, rounds: 1 })
  })
})
