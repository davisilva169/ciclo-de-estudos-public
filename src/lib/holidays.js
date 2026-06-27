// ---------------------------------------------------------------------------
// Feriados nacionais do Brasil + datas móveis (Carnaval, Sexta-feira Santa e
// Corpus Christi), calculadas a partir da Páscoa. Carnaval e Corpus Christi são
// pontos facultativos, mas entram aqui por serem amplamente observados.
// ---------------------------------------------------------------------------

// Domingo de Páscoa pelo algoritmo de Meeus/Jones/Butcher.
function easterSunday(year) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31) // 3 = março, 4 = abril
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

function keyOf(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}
function addDays(dt, n) { const x = new Date(dt); x.setDate(x.getDate() + n); return x }

const cache = {}

// Mapa { 'YYYY-MM-DD': 'Nome do feriado' } para o ano informado.
export function holidaysForYear(year) {
  if (cache[year]) return cache[year]
  const map = {}
  const fixed = [
    ['01-01', 'Confraternização Universal'],
    ['04-21', 'Tiradentes'],
    ['05-01', 'Dia do Trabalho'],
    ['09-07', 'Independência do Brasil'],
    ['10-12', 'Nossa Senhora Aparecida'],
    ['11-02', 'Finados'],
    ['11-15', 'Proclamação da República'],
    ['12-25', 'Natal'],
  ]
  for (const [md, name] of fixed) map[`${year}-${md}`] = name
  if (year >= 2024) map[`${year}-11-20`] = 'Consciência Negra' // nacional desde 2024

  const easter = easterSunday(year)
  map[keyOf(addDays(easter, -47))] = 'Carnaval'
  map[keyOf(addDays(easter, -2))] = 'Sexta-feira Santa'
  map[keyOf(addDays(easter, 60))] = 'Corpus Christi'

  cache[year] = map
  return map
}

// Nome do feriado para uma data 'YYYY-MM-DD', ou null.
export function holidayName(dateStr) {
  const year = parseInt(dateStr.slice(0, 4), 10)
  if (Number.isNaN(year)) return null
  return holidaysForYear(year)[dateStr] || null
}
