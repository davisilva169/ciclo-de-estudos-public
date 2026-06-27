import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, UserPlus, UserRound, Lock, Eye, EyeOff, ShieldCheck, CheckCircle2 } from 'lucide-react'
import { useProfile } from '../lib/ProfileContext.jsx'
import './auth.css'

export default function CreateProfile() {
  const { createProfile, selectProfile } = useProfile()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')

  function submit() {
    if (!name.trim()) { setErr('Dê um nome ao perfil.'); return }
    const p = createProfile({ name, password })
    selectProfile(p.id)
    navigate('/app/ciclos')
  }

  return (
    <div className="auth auth-light">
      <button className="auth-back" onClick={() => navigate('/')}>
        <ArrowLeft size={18} /> Voltar
      </button>

      <div className="auth-inner">
        <div className="auth-icon" style={{ width: 72, height: 72 }}><UserPlus size={34} /></div>
        <h1 style={{ fontSize: 26 }}>Criar novo perfil</h1>
        <p className="auth-card-sub" style={{ marginTop: 8, maxWidth: 320 }}>
          Crie seu perfil para começar a registrar seu ciclo de estudos.
        </p>

        <div className="auth-card" style={{ marginTop: 24, boxShadow: 'var(--shadow)' }}>
          <label className="field-label">Nome do perfil <span className="req">*</span></label>
          <div className="field-icon">
            <UserRound size={17} />
            <input
              className="field" autoFocus value={name}
              onChange={(e) => { setName(e.target.value); setErr('') }}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="Ex.: Vestibular 2025"
            />
          </div>

          <label className="field-label" style={{ marginTop: 18 }}>Senha (opcional)</label>
          <div className="field-icon">
            <Lock size={17} />
            <input
              className="field" type={show ? 'text' : 'password'} value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="Digite uma senha (opcional)"
            />
            <button className="eye" type="button" onClick={() => setShow((s) => !s)} aria-label="Mostrar senha">
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          <div className="auth-info-box">
            <ShieldCheck size={17} />
            <span>A senha é opcional e serve para proteger seu perfil neste dispositivo.</span>
          </div>

          {err && <p className="auth-error">{err}</p>}

          <button className="btn btn-primary btn-block btn-lg" style={{ marginTop: 22 }} onClick={submit}>
            <CheckCircle2 size={18} /> Criar perfil
          </button>
          <button className="btn btn-outline btn-block" style={{ marginTop: 10 }} onClick={() => navigate('/')}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}
