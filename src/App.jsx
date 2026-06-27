import { HashRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { ProfileProvider, useProfile } from './lib/ProfileContext.jsx'
import Sidebar from './components/Sidebar.jsx'
import ProfileSelect from './pages/ProfileSelect.jsx'
import CreateProfile from './pages/CreateProfile.jsx'
import CyclesList from './pages/CyclesList.jsx'
import CreateCycle from './pages/CreateCycle.jsx'
import ExecuteCycle from './pages/ExecuteCycle.jsx'
import Calendar from './pages/Calendar.jsx'
import Statistics from './pages/Statistics.jsx'
import SettingsPage from './pages/Settings.jsx'

// Layout interno: protege as rotas /app e mostra a barra lateral.
function AppShell() {
  const { profileId } = useProfile()
  if (!profileId) return <Navigate to="/" replace />
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main"><Outlet /></main>
    </div>
  )
}

export default function App() {
  return (
    <ProfileProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<ProfileSelect />} />
          <Route path="/criar-perfil" element={<CreateProfile />} />
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Navigate to="ciclos" replace />} />
            <Route path="ciclos" element={<CyclesList />} />
            <Route path="ciclos/novo" element={<CreateCycle />} />
            <Route path="ciclos/editar/:id" element={<CreateCycle />} />
            <Route path="executar" element={<ExecuteCycle />} />
            <Route path="calendario" element={<Calendar />} />
            <Route path="estatisticas" element={<Statistics />} />
            <Route path="configuracoes" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ProfileProvider>
  )
}
