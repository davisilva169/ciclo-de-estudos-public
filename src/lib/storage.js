// ---------------------------------------------------------------------------
// Camada de persistência. Hoje usa localStorage; amanhã, para plugar um
// backend, basta reimplementar estas funções (ex.: fetch para uma API) sem
// tocar em nenhuma tela. Todo o resto do app só conversa com este módulo.
// ---------------------------------------------------------------------------

import { defaultSettings, uid } from './helpers.js'

const NS = 'ciclo-de-estudos'
const K_PROFILES = `${NS}:profiles`
const K_CURRENT = `${NS}:current`
const K_DATA = (profileId) => `${NS}:data:${profileId}`

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.error('Falha ao salvar no localStorage:', e)
  }
}

// --------------------------------- Perfis ----------------------------------

export function getProfiles() {
  return read(K_PROFILES, [])
}

export function getCurrentProfileId() {
  return read(K_CURRENT, null)
}

export function setCurrentProfileId(id) {
  if (id == null) localStorage.removeItem(K_CURRENT)
  else write(K_CURRENT, id)
}

export function createProfile({ name, password }) {
  const profiles = getProfiles()
  const profile = {
    id: uid('perfil'),
    name: name.trim(),
    // Aviso: em um app local, guardar a senha em texto é só uma barreira
    // simbólica "neste dispositivo" — não é segurança real. Ao adicionar
    // backend, troque por hash no servidor.
    password: password ? String(password) : null,
    createdAt: new Date().toISOString(),
    lastAccess: new Date().toISOString(),
  }
  profiles.push(profile)
  write(K_PROFILES, profiles)
  // Inicializa o "espaço de dados" do perfil.
  write(K_DATA(profile.id), { cycles: [], logs: [], settings: defaultSettings() })
  return profile
}

export function touchProfile(id) {
  const profiles = getProfiles()
  const p = profiles.find((x) => x.id === id)
  if (p) {
    p.lastAccess = new Date().toISOString()
    write(K_PROFILES, profiles)
  }
}

export function updateProfile(id, patch) {
  const profiles = getProfiles()
  const idx = profiles.findIndex((x) => x.id === id)
  if (idx >= 0) {
    profiles[idx] = { ...profiles[idx], ...patch }
    write(K_PROFILES, profiles)
  }
  return profiles[idx]
}

export function deleteProfile(id) {
  const profiles = getProfiles().filter((x) => x.id !== id)
  write(K_PROFILES, profiles)
  localStorage.removeItem(K_DATA(id))
  if (getCurrentProfileId() === id) setCurrentProfileId(null)
}

// --------------------- Dados de um perfil (ciclos/logs) ---------------------

function getData(profileId) {
  return read(K_DATA(profileId), { cycles: [], logs: [], settings: defaultSettings(), notes: {} })
}

function setData(profileId, data) {
  write(K_DATA(profileId), data)
}

export function getCycles(profileId) {
  return getData(profileId).cycles
}

export function saveCycle(profileId, cycle) {
  const data = getData(profileId)
  const idx = data.cycles.findIndex((c) => c.id === cycle.id)
  if (idx >= 0) data.cycles[idx] = cycle
  else data.cycles.push(cycle)
  setData(profileId, data)
  return cycle
}

export function deleteCycle(profileId, cycleId) {
  const data = getData(profileId)
  data.cycles = data.cycles.filter((c) => c.id !== cycleId)
  setData(profileId, data)
}

export function getLogs(profileId) {
  return getData(profileId).logs
}

export function addLog(profileId, log) {
  const data = getData(profileId)
  data.logs.push({ id: uid('log'), createdAt: new Date().toISOString(), ...log })
  setData(profileId, data)
}

// Edita uma sessão registrada (ex.: corrigir a duração).
export function updateLog(profileId, logId, patch) {
  const data = getData(profileId)
  const idx = data.logs.findIndex((l) => l.id === logId)
  if (idx >= 0) {
    data.logs[idx] = { ...data.logs[idx], ...patch }
    setData(profileId, data)
  }
}

// Apaga uma sessão registrada.
export function deleteLog(profileId, logId) {
  const data = getData(profileId)
  data.logs = data.logs.filter((l) => l.id !== logId)
  setData(profileId, data)
}

export function getSettings(profileId) {
  return getData(profileId).settings || defaultSettings()
}

export function saveSettings(profileId, settings) {
  const data = getData(profileId)
  data.settings = settings
  setData(profileId, data)
}

// --------------------- Observações por matéria ----------------------------
// Guardadas por ciclo/matéria: { [cycleId]: { [subjectId]: { text, updatedAt } } }.
// Mostram "onde você parou" e persistem entre sessões.

export function getNotes(profileId) {
  return getData(profileId).notes || {}
}

export function saveSubjectNote(profileId, cycleId, subjectId, text) {
  const data = getData(profileId)
  if (!data.notes) data.notes = {}
  if (!data.notes[cycleId]) data.notes[cycleId] = {}
  data.notes[cycleId][subjectId] = { text, updatedAt: new Date().toISOString() }
  setData(profileId, data)
}

// Apaga só os logs de estudo (útil para testes); mantém perfil e ciclos.
export function clearLogs(profileId) {
  const data = getData(profileId)
  data.logs = []
  setData(profileId, data)
}

// --------------------- Exportar / importar (backup local) ------------------
// Permite levar os dados de um perfil para um arquivo JSON e restaurá-los
// depois — útil antes de existir backend, para não perder nada.

export function exportData(profileId) {
  const data = getData(profileId)
  const profile = getProfiles().find((p) => p.id === profileId)
  return {
    app: 'ciclo-de-estudos',
    version: 1,
    exportedAt: new Date().toISOString(),
    profileName: profile?.name || null,
    data: {
      cycles: data.cycles || [],
      logs: data.logs || [],
      settings: data.settings || defaultSettings(),
      notes: data.notes || {},
    },
  }
}

export function importData(profileId, payload) {
  try {
    const incoming = payload?.data ?? payload
    if (!incoming || typeof incoming !== 'object') return { ok: false, error: 'Arquivo em formato inesperado.' }
    const data = {
      cycles: Array.isArray(incoming.cycles) ? incoming.cycles : [],
      logs: Array.isArray(incoming.logs) ? incoming.logs : [],
      settings: incoming.settings && typeof incoming.settings === 'object'
        ? { ...defaultSettings(), ...incoming.settings }
        : defaultSettings(),
      notes: incoming.notes && typeof incoming.notes === 'object' ? incoming.notes : {},
    }
    setData(profileId, data)
    return { ok: true }
  } catch {
    return { ok: false, error: 'Não foi possível ler o arquivo.' }
  }
}
