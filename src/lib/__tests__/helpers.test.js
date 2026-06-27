import { describe, it, expect } from 'vitest'
import { reorderOnComplete, computeAutoGoals } from '../helpers.js'

describe('reorderOnComplete', () => {
  it('move a matéria concluída à frente para a posição "feita" (cenário do print)', () => {
    // order = [m1, m2, m1, m2, m3]; já feito m1 (allDone=1); conclui m3 (idx 4)
    const order = ['m1', 'm2', 'm1', 'm2', 'm3']
    const next = reorderOnComplete(order, 4, 1)
    expect(next).toEqual(['m1', 'm3', 'm2', 'm1', 'm2'])
    // slot recém-concluído (índice 1) agora é m3 — o que foi de fato feito
    expect(next[1]).toBe('m3')
  })

  it('não mexe na ordem quando se conclui a matéria sequencial (currentIdx === allDone)', () => {
    const order = ['m1', 'm2', 'm3']
    expect(reorderOnComplete(order, 0, 0)).toBe(order) // mesma referência
  })

  it('ignora índices inválidos / concluir matéria já feita', () => {
    const order = ['m1', 'm2', 'm3']
    expect(reorderOnComplete(order, 0, 2)).toBe(order)  // currentIdx < allDone
    expect(reorderOnComplete(order, 9, 1)).toBe(order)  // fora do array
  })
})

describe('computeAutoGoals', () => {
  it('calcula meta = sessões × duração para cada dia', () => {
    const spd = { mon: 2, tue: 3, wed: 0, thu: 1, fri: 2, sat: 1, sun: 1 }
    const g = computeAutoGoals(spd, 50)
    expect(g.mon).toBe(100)
    expect(g.tue).toBe(150)
    expect(g.wed).toBe(0)
    expect(g.thu).toBe(50)
    expect(g.sat).toBe(50)
  })
})
