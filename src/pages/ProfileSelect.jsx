import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, ChevronRight, UserRound, Lock } from 'lucide-react'
import { useProfile } from '../lib/ProfileContext.jsx'
import { initials, PALETTE } from '../lib/helpers.js'
import Modal from '../components/Modal.jsx'
import './auth.css'

function lastAccessLabel(iso) {
  if (!iso) return 'Nunca acessado'
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  const yest = new Date(now); yest.setDate(now.getDate() - 1)
  const isYest = d.toDateString() === yest.toDateString()
  const hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (sameDay) return `Último acesso: hoje, ${hm}`
  if (isYest) return `Último acesso: ontem, ${hm}`
  return `Último acesso: ${d.toLocaleDateString('pt-BR')}, ${hm}`
}

export default function ProfileSelect() {
  const { profiles, selectProfile } = useProfile()
  const navigate = useNavigate()
  const [askPassword, setAskPassword] = useState(null)
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')

  function enter(profile) {
    if (profile.password) { setAskPassword(profile); setPw(''); setErr('') }
    else { selectProfile(profile.id); navigate('/app/ciclos') }
  }
  function confirmPassword() {
    if (pw === askPassword.password) { selectProfile(askPassword.id); navigate('/app/ciclos') }
    else setErr('Senha incorreta.')
  }

  return (
    <div className="auth auth-scene">
      <div className="auth-bg" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}fundo.svg)` }} />
      <div className="auth-inner">
        <img src="./logo.png" alt="" className="auth-logo" />
        <h1 className="auth-title">Ciclo de Estudos</h1>
        <p className="auth-subtitle">Registre. Acompanhe. Evolua.</p>

        <div className="auth-card">
          <div className="auth-icon"><UserRound size={30} /></div>
          <h2>Perfis</h2>
          <p className="auth-card-sub">Escolha um perfil para continuar<br />ou crie um novo perfil.</p>

          {profiles.length > 0 ? (
            <>
              <div className="profiles-label">Perfis existentes</div>
              {profiles.map((p, i) => (
                <button key={p.id} className="profile-item" onClick={() => enter(p)}>
                  <span className="pi-avatar" style={{ background: PALETTE[i % PALETTE.length] }}>{initials(p.name)}</span>
                  <span className="pi-info">
                    <strong>{p.name}</strong>
                    <small>{lastAccessLabel(p.lastAccess)}</small>
                  </span>
                  <ChevronRight size={18} color="var(--text-3)" />
                </button>
              ))}
              <div className="auth-or">ou</div>
            </>
          ) : (
            <p className="auth-card-sub" style={{ marginTop: 4 }}>
              Nenhum perfil ainda. Crie o seu primeiro perfil abaixo.
            </p>
          )}

          <button className="btn btn-outline btn-block btn-lg" onClick={() => navigate('/criar-perfil')}>
            <Plus size={18} /> Criar novo perfil
          </button>
        </div>
      </div>

      {askPassword && (
        <Modal title={`Entrar como ${askPassword.name}`} onClose={() => setAskPassword(null)} width={400}>
          <label className="field-label">Senha do perfil</label>
          <div className="field-icon">
            <Lock size={17} />
            <input
              className="field" type="password" autoFocus value={pw}
              onChange={(e) => { setPw(e.target.value); setErr('') }}
              onKeyDown={(e) => e.key === 'Enter' && confirmPassword()}
              placeholder="Digite a senha"
            />
          </div>
          {err && <p className="auth-error">{err}</p>}
          <div className="row gap-12" style={{ justifyContent: 'flex-end', marginTop: 20 }}>
            <button className="btn btn-ghost" onClick={() => setAskPassword(null)}>Cancelar</button>
            <button className="btn btn-primary" onClick={confirmPassword}>Entrar</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
