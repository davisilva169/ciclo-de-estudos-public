import { describe, it, expect } from 'vitest'
import { holidaysForYear, holidayName } from '../holidays.js'

describe('holidaysForYear', () => {
  it('inclui os feriados fixos nacionais', () => {
    const h = holidaysForYear(2026)
    expect(h['2026-01-01']).toBe('Confraternização Universal')
    expect(h['2026-04-21']).toBe('Tiradentes')
    expect(h['2026-05-01']).toBe('Dia do Trabalho')
    expect(h['2026-09-07']).toBe('Independência do Brasil')
    expect(h['2026-10-12']).toBe('Nossa Senhora Aparecida')
    expect(h['2026-11-02']).toBe('Finados')
    expect(h['2026-11-15']).toBe('Proclamação da República')
    expect(h['2026-12-25']).toBe('Natal')
  })

  it('Consciência Negra só a partir de 2024', () => {
    expect(holidaysForYear(2026)['2026-11-20']).toBe('Consciência Negra')
    expect(holidaysForYear(2023)['2023-11-20']).toBeUndefined()
  })

  it('calcula as datas móveis pela Páscoa (validado 2024–2026)', () => {
    // Páscoa: 2024-03-31, 2025-04-20, 2026-04-05
    expect(holidayName('2026-02-17')).toBe('Carnaval')         // Páscoa - 47
    expect(holidayName('2026-04-03')).toBe('Sexta-feira Santa') // Páscoa - 2
    expect(holidayName('2026-06-04')).toBe('Corpus Christi')    // Páscoa + 60

    expect(holidayName('2025-03-04')).toBe('Carnaval')
    expect(holidayName('2025-04-18')).toBe('Sexta-feira Santa')
    expect(holidayName('2025-06-19')).toBe('Corpus Christi')

    expect(holidayName('2024-03-29')).toBe('Sexta-feira Santa')
  })

  it('holidayName devolve null em dia comum', () => {
    expect(holidayName('2026-03-10')).toBeNull()
  })
})
