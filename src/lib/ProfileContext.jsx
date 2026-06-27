// ---------------------------------------------------------------------------
// Estado global do app: perfil atual, ciclos, logs e configurações.
// Versão PÚBLICA: 100% local (sem nuvem/sync). Tudo passa por aqui e delega
// para src/lib/storage.js. Quando algo muda, recarregamos do storage.
// ---------------------------------------------------------------------------

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as db from './storage.js'

const ProfileContext = createContext(null)

export function ProfileProvider({ children }) {
  const [profileId, setProfileId] = useState(() => db.getCurrentProfileId())
  const [profiles, setProfiles] = useState(() => db.getProfiles())
  const [tick, setTick] = useState(0) // força recarregar dados do perfil

  const refresh = useCallback(() => setTick((t) => t + 1), [])
  const refreshProfiles = useCallback(() => setProfiles(db.getProfiles()), [])

  // Perfil atual (objeto completo).
  const profile = useMemo(
    () => profiles.find((p) => p.id === profileId) || null,
    [profiles, profileId],
  )

  // Dados derivados do perfil ativo. Recarrega quando tick/profileId muda.
  const cycles = useMemo(() => (profileId ? db.getCycles(profileId) : []), [profileId, tick])
  const logs = useMemo(() => (profileId ? db.getLogs(profileId) : []), [profileId, tick])
  const settings = useMemo(() => (profileId ? db.getSettings(profileId) : null), [profileId, tick])
  const notes = useMemo(() => (profileId ? db.getNotes(profileId) : {}), [profileId, tick])

  // ------------------------------- Perfis --------------------------------
  const selectProfile = useCallback((id) => {
    db.setCurrentProfileId(id)
    db.touchProfile(id)
    setProfileId(id)
    refreshProfiles()
  }, [refreshProfiles])

  const logout = useCallback(() => {
    db.setCurrentProfileId(null)
    setProfileId(null)
  }, [])

  const createProfile = useCallback((data) => {
    const p = db.createProfile(data)
    refreshProfiles()
    return p
  }, [refreshProfiles])

  const updateProfile = useCallback((id, patch) => {
    db.updateProfile(id, patch)
    refreshProfiles()
  }, [refreshProfiles])

  const removeProfile = useCallback((id) => {
    db.deleteProfile(id)
    if (id === profileId) setProfileId(null)
    refreshProfiles()
    return Promise.resolve()
  }, [profileId, refreshProfiles])

  // -------------------------- Ciclos / logs ------------------------------
  const saveCycle = useCallback((cycle) => { db.saveCycle(profileId, cycle); refresh() }, [profileId, refresh])
  const removeCycle = useCallback((cycleId) => { db.deleteCycle(profileId, cycleId); refresh() }, [profileId, refresh])
  const addLog = useCallback((log) => { db.addLog(profileId, log); refresh() }, [profileId, refresh])
  const updateLog = useCallback((logId, patch) => { db.updateLog(profileId, logId, patch); refresh() }, [profileId, refresh])
  const deleteLog = useCallback((logId) => { db.deleteLog(profileId, logId); refresh() }, [profileId, refresh])

  const exportData = useCallback(() => db.exportData(profileId), [profileId])
  const importData = useCallback((payload) => {
    const res = db.importData(profileId, payload)
    refresh()
    return res
  }, [profileId, refresh])

  const saveSettings = useCallback((next) => { db.saveSettings(profileId, next); refresh() }, [profileId, refresh])
  const saveSubjectNote = useCallback((cycleId, subjectId, text) => {
    db.saveSubjectNote(profileId, cycleId, subjectId, text); refresh()
  }, [profileId, refresh])

  // Mantém profiles sincronizado se outra aba mudar o storage.
  useEffect(() => {
    const onStorage = () => { refreshProfiles(); refresh() }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [refreshProfiles, refresh])

  const value = {
    profiles, profile, profileId,
    cycles, logs, settings, notes,
    selectProfile, logout, createProfile, updateProfile, removeProfile,
    saveCycle, removeCycle, addLog, updateLog, deleteLog,
    saveSettings, saveSubjectNote, exportData, importData,
  }

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

export function useProfile() {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile precisa estar dentro de <ProfileProvider>')
  return ctx
}
