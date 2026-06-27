// ---------------------------------------------------------------------------
// Constantes, valores padrão e funções utilitárias compartilhadas pelo app.
// ---------------------------------------------------------------------------

// Cores disponíveis para matérias e ciclos (mesma família do mockup).
export const PALETTE = [
  '#6246ea', // roxo (primária)
  '#22c55e', // verde
  '#3b82f6', // azul
  '#f97316', // laranja
  '#eab308', // amarelo
  '#ec4899', // rosa
  '#14b8a6', // teal
  '#ef4444', // vermelho
  '#8b5cf6', // violeta
  '#06b6d4', // ciano
]

// Ícones (nomes do lucide-react) que o usuário pode escolher para um ciclo.
export const CYCLE_ICONS = [
  'BookOpen', 'Stethoscope', 'Landmark', 'Scale', 'Calculator',
  'FlaskConical', 'Atom', 'Globe', 'Code', 'Brain', 'GraduationCap', 'Briefcase',
]

export const FREQUENCIES = ['Diariamente', 'Semanalmente', 'Personalizada']

// Chaves curtas dos dias da semana, em ordem (segunda a domingo).
export const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
export const WEEKDAY_LABELS = {
  mon: 'Segunda-feira', tue: 'Terça-feira', wed: 'Quarta-feira',
  thu: 'Quinta-feira', fri: 'Sexta-feira', sat: 'Sábado', sun: 'Domingo',
}
export const WEEKDAY_SHORT = {
  mon: 'Seg', tue: 'Ter', wed: 'Qua', thu: 'Qui', fri: 'Sex', sat: 'Sáb', sun: 'Dom',
}

// Sons ambientes disponíveis no executar ciclo.
export const AMBIENT_SOUNDS = [
  { id: 'branco', label: 'Branco' },
  { id: 'cinza', label: 'Cinza' },
  { id: 'marrom', label: 'Marrom' },
  { id: 'chuva', label: 'Chuva' },
]

// Configurações padrão de um perfil recém-criado.
export function defaultSettings() {
  const sessionsPerDay = { mon: 2, tue: 2, wed: 2, thu: 2, fri: 2, sat: 1, sun: 1 }
  const defaultSessionMinutes = 50
  return {
    defaultSessionMinutes,
    autoGoals: true, // metas = sessões do dia × duração da sessão
    dailyGoals: computeAutoGoals(sessionsPerDay, defaultSessionMinutes),
    sessionsPerDay,
    dayStartTime: '08:00',      // horário de início do plano do dia
    sessionGapMinutes: 10,      // intervalo entre o início de uma sessão e a próxima
    pauseReminder: true,
    includeWeekendsInGoals: true,
    showHoursInCalendar: true,
    showHolidays: true,
    ambientSound: 'branco',
    ambientVolume: 60,
    notifVolume: 70,
    colors: {
      met: '#22c55e',
      partial: '#eab308',
      missed: '#ef4444',
      none: '#cbd5e1',
      highlight: '#6246ea',
    },
  }
}

// Meta diária (min) = nº de sessões do dia × duração da sessão.
export function computeAutoGoals(sessionsPerDay, minutes) {
  const goals = {}
  for (const k of WEEKDAY_KEYS) goals[k] = (sessionsPerDay?.[k] || 0) * (minutes || 0)
  return goals
}

// Ao concluir uma sessão de uma matéria que estava "à frente" no plano
// (currentIdx > allDone), move essa matéria para a posição que será marcada
// como feita (allDone) e empurra as intermediárias. Devolve a MESMA referência
// quando não há nada a reordenar. Mantém o "Plano do dia" fiel ao que foi feito.
export function reorderOnComplete(order, currentIdx, allDone) {
  if (!Array.isArray(order)) return order
  if (currentIdx <= allDone || currentIdx >= order.length) return order
  const next = [...order]
  const [moved] = next.splice(currentIdx, 1)
  next.splice(allDone, 0, moved)
  return next
}

// ----------------------------- Datas e tempo ------------------------------

// 'YYYY-MM-DD' no fuso local (evita o deslocamento do toISOString em UTC).
export function dateKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Converte JS getDay() (0=domingo) para nossa chave (mon..sun).
export function weekdayKeyFromDate(d) {
  return WEEKDAY_KEYS[(d.getDay() + 6) % 7]
}

// Formata segundos como "2h 15min", "45min" ou "30s".
export function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h > 0) return m > 0 ? `${h}h ${m}min` : `${h}h`
  if (m > 0) return `${m}min`
  return `${s}s`
}

// Formata minutos como "4h 00min" ou "90min".
export function formatMinutes(min) {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}min`
  return `${m}min`
}

// mm:ss para o cronômetro.
export function formatClock(sec) {
  const s = Math.max(0, Math.round(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

// id curto e razoavelmente único, suficiente para uso local.
export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

// Iniciais para o avatar do perfil.
export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0][0].toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
