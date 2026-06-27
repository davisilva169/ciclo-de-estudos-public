import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Settings as Cog, RefreshCw, CalendarDays, Target, UserRound, Lock, Trash2,
  CheckCircle2, Volume2, Pencil, Download, Upload,
} from 'lucide-react'
import { useProfile } from '../lib/ProfileContext.jsx'
import { ConfirmDialog } from '../components/Modal.jsx'
import Icon from '../components/Icon.jsx'
import NumberField from '../components/NumberField.jsx'
import {
  WEEKDAY_KEYS, WEEKDAY_LABELS, AMBIENT_SOUNDS, defaultSettings,
  computeAutoGoals, formatMinutes,
} from '../lib/helpers.js'
import { cycleProgress } from '../lib/stats.js'
import './settings.css'

const TABS = [
  { id: 'geral', label: 'Geral', icon: Cog },
  { id: 'ciclos', label: 'Ciclos', icon: RefreshCw },
  { id: 'calendario', label: 'Calendário', icon: CalendarDays },
  { id: 'metas', label: 'Metas', icon: Target },
  { id: 'conta', label: 'Perfil', icon: UserRound },
]

function Toggle({ on, onChange }) {
  return <button type="button" className={'toggle' + (on ? ' on' : '')} onClick={() => onChange(!on)} aria-pressed={on} />
}

export default function SettingsPage() {
  const { settings, saveSettings, profile, updateProfile, removeProfile, cycles, logs, removeCycle } = useProfile()
  const navigate = useNavigate()
  const [tab, setTab] = useState('geral')

  const s = settings || defaultSettings()
  const autoGoals = s.autoGoals !== false
  function patch(p) { saveSettings({ ...s, ...p }) }
  function patchGoal(day, val) { patch({ dailyGoals: { ...s.dailyGoals, [day]: Math.max(0, val) } }) }
  function patchSessions(day, val) {
    const nextSessions = { ...s.sessionsPerDay, [day]: Math.max(0, val) }
    const p = { sessionsPerDay: nextSessions }
    if (autoGoals) p.dailyGoals = computeAutoGoals(nextSessions, s.defaultSessionMinutes)
    patch(p)
  }
  function patchDuration(n) {
    const p = { defaultSessionMinutes: n }
    if (autoGoals) p.dailyGoals = computeAutoGoals(s.sessionsPerDay, n)
    patch(p)
  }
  function setAutoGoals(on) {
    const p = { autoGoals: on }
    if (on) p.dailyGoals = computeAutoGoals(s.sessionsPerDay, s.defaultSessionMinutes)
    patch(p)
  }
  function patchColor(key, val) { patch({ colors: { ...s.colors, [key]: val } }) }

  // Mantém as metas em sincronia com sessões×duração ao abrir as configurações
  // (cobre perfis antigos cujas metas ainda não foram recalculadas).
  useEffect(() => {
    if (s.autoGoals === false) return
    const computed = computeAutoGoals(s.sessionsPerDay, s.defaultSessionMinutes)
    const same = WEEKDAY_KEYS.every((k) => computed[k] === s.dailyGoals?.[k])
    if (!same) saveSettings({ ...s, dailyGoals: computed })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div>
      <div className="page-head"><h1>Configurações</h1><p>Personalize sua experiência.</p></div>

      <div className="settings-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'sel' : ''} onClick={() => setTab(t.id)}>
            <t.icon size={16} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'geral' && (
        <div className="set-grid">
          <div className="card set-card">
            <h3>Tempo padrão dos ciclos</h3>
            <p className="set-sub">Defina a duração padrão de cada sessão de estudo.</p>
            <div className="set-row">
              <div className="sr-label"><strong>Duração padrão da sessão</strong><small>Usada no plano e no cronômetro.</small></div>
              <div className="num-suffix">
                <NumberField className="field" value={s.defaultSessionMinutes} min={1}
                  onChange={patchDuration} />
                <span className="suf">min</span>
              </div>
            </div>
          </div>

          <div className="card set-card">
            <h3>Sons e áudio</h3>
            <p className="set-sub">Personalize os sons do cronômetro e das notificações.</p>
            <div className="set-field">
              <label className="field-label">Som ambiente padrão</label>
              <select className="field" value={s.ambientSound} onChange={(e) => patch({ ambientSound: e.target.value })}>
                {AMBIENT_SOUNDS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
            </div>
            <div className="vol-row">
              <label>Volume do som ambiente</label>
              <div className="vr"><Volume2 size={16} color="var(--text-3)" />
                <input type="range" min={0} max={100} value={s.ambientVolume} onChange={(e) => patch({ ambientVolume: +e.target.value })} />
                <span style={{ width: 36, textAlign: 'right' }}>{s.ambientVolume}%</span>
              </div>
            </div>
            <div className="vol-row">
              <label>Volume das notificações</label>
              <div className="vr"><Volume2 size={16} color="var(--text-3)" />
                <input type="range" min={0} max={100} value={s.notifVolume} onChange={(e) => patch({ notifVolume: +e.target.value })} />
                <span style={{ width: 36, textAlign: 'right' }}>{s.notifVolume}%</span>
              </div>
            </div>
            <div className="set-row">
              <div className="sr-label"><strong>Tocar som apenas durante o estudo</strong><small>O som ambiente para nas pausas.</small></div>
              <Toggle on={s.pauseReminder} onChange={(v) => patch({ pauseReminder: v })} />
            </div>
          </div>

          <div className="card set-card">
            <h3>Planejar sessões por dia</h3>
            <p className="set-sub">Defina quantas sessões você pretende fazer por dia do ciclo.</p>
            {WEEKDAY_KEYS.map((d) => (
              <div key={d} className="set-row">
                <div className="sr-label"><strong>{WEEKDAY_LABELS[d]}</strong></div>
                <NumberField className="field" value={s.sessionsPerDay[d]} min={0}
                  onChange={(n) => patchSessions(d, n)} />
              </div>
            ))}
          </div>

          <div className="card set-card">
            <h3>Plano do dia</h3>
            <p className="set-sub">A que horas você começa a estudar e o intervalo entre as sessões. O "Plano do dia" usa isso para montar os horários.</p>
            <div className="set-row">
              <div className="sr-label"><strong>Início do dia</strong><small>Horário da primeira sessão.</small></div>
              <input className="field" type="time" value={s.dayStartTime || '08:00'}
                onChange={(e) => patch({ dayStartTime: e.target.value })} style={{ maxWidth: 130 }} />
            </div>
            <div className="set-row">
              <div className="sr-label"><strong>Intervalo entre sessões</strong><small>Pausa entre o fim de uma e o início da próxima.</small></div>
              <div className="num-suffix">
                <NumberField className="field" value={s.sessionGapMinutes ?? 10} min={0}
                  onChange={(n) => patch({ sessionGapMinutes: n })} />
                <span className="suf">min</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'calendario' && (
        <div className="set-grid">
          <div className="card set-card">
            <h3>Cores e indicadores</h3>
            <p className="set-sub">Escolha as cores usadas no calendário.</p>
            {[
              ['met', 'Meta atingida'], ['partial', 'Meta parcial'],
              ['missed', 'Meta não atingida'], ['none', 'Sem registros'], ['highlight', 'Cor de destaque'],
            ].map(([key, label]) => (
              <div key={key} className="color-row">
                <span className="cr-label"><span className="dot" style={{ background: s.colors[key] }} /> {label}</span>
                <input className="color-swatch" type="color" value={s.colors[key]} onChange={(e) => patchColor(key, e.target.value)} />
              </div>
            ))}
          </div>

          <div className="card set-card">
            <h3>Parâmetros do calendário</h3>
            <p className="set-sub">Defina como os dias aparecem no calendário.</p>
            <div className="set-row">
              <div className="sr-label"><strong>Mostrar horas no calendário</strong><small>Exibe o tempo estudado em cada dia.</small></div>
              <Toggle on={s.showHoursInCalendar} onChange={(v) => patch({ showHoursInCalendar: v })} />
            </div>
            <div className="set-row">
              <div className="sr-label"><strong>Mostrar feriados</strong><small>Destaca feriados no calendário.</small></div>
              <Toggle on={s.showHolidays} onChange={(v) => patch({ showHolidays: v })} />
            </div>
          </div>
        </div>
      )}

      {tab === 'metas' && (
        <div className="set-grid">
          <div className="card set-card">
            <h3>Metas diárias por dia da semana</h3>
            <p className="set-sub">
              {autoGoals
                ? 'Calculadas automaticamente: sessões planejadas no dia × duração da sessão.'
                : 'Defina manualmente sua meta diária de tempo de estudo.'}
            </p>
            <div className="set-row">
              <div className="sr-label">
                <strong>Calcular metas automaticamente</strong>
                <small>Meta = sessões do dia × {s.defaultSessionMinutes} min por sessão.</small>
              </div>
              <Toggle on={autoGoals} onChange={setAutoGoals} />
            </div>
            {WEEKDAY_KEYS.map((d) => (
              <div key={d} className="set-row">
                <div className="sr-label">
                  <strong>{WEEKDAY_LABELS[d]}</strong>
                  {autoGoals && <small>{s.sessionsPerDay[d] || 0} × {s.defaultSessionMinutes} min</small>}
                </div>
                {autoGoals ? (
                  <div className="goal-auto">{formatMinutes((s.sessionsPerDay[d] || 0) * s.defaultSessionMinutes)}</div>
                ) : (
                  <div className="num-suffix">
                    <NumberField className="field" value={s.dailyGoals[d]} min={0}
                      onChange={(n) => patchGoal(d, n)} />
                    <span className="suf">min</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="card set-card">
            <h3>Opções de meta</h3>
            <p className="set-sub">Ajustes gerais para o cálculo das metas.</p>
            <div className="set-row">
              <div className="sr-label"><strong>Incluir fins de semana e feriados</strong><small>Considera sábado e domingo nas metas.</small></div>
              <Toggle on={s.includeWeekendsInGoals} onChange={(v) => patch({ includeWeekendsInGoals: v })} />
            </div>
          </div>
        </div>
      )}

      {tab === 'ciclos' && <CiclosTab cycles={cycles} logs={logs} navigate={navigate} removeCycle={removeCycle} />}

      {tab === 'conta' && <ContaTab profile={profile} updateProfile={updateProfile} removeProfile={removeProfile} navigate={navigate} />}
    </div>
  )
}

function CiclosTab({ cycles, logs, navigate, removeCycle }) {
  const [del, setDel] = useState(null)
  return (
    <div className="card set-card" style={{ maxWidth: 640 }}>
      <h3>Gerenciar ciclos</h3>
      <p className="set-sub">Edite ou remova seus ciclos de estudo.</p>
      {cycles.length === 0 && <p className="dim">Nenhum ciclo criado ainda.</p>}
      {cycles.map((c) => {
        const prog = cycleProgress(c, logs)
        return (
          <div key={c.id} className="set-row">
            <div className="sr-label" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="cycle-ic" style={{ width: 36, height: 36, borderRadius: 10, background: c.color + '22', color: c.color }}>
                <Icon name={c.icon} size={18} />
              </span>
              <span><strong>{c.name}</strong><small>{prog.done}/{prog.total} sessões · {prog.pct}%</small></span>
            </div>
            <div className="row gap-8">
              <button className="btn btn-ghost" onClick={() => navigate('/app/ciclos/editar/' + c.id)}><Pencil size={15} /> Editar</button>
              <button className="btn btn-danger" onClick={() => setDel(c)}><Trash2 size={15} /></button>
            </div>
          </div>
        )
      })}
      <button className="btn btn-outline" style={{ marginTop: 16 }} onClick={() => navigate('/app/ciclos/novo')}>Criar novo ciclo</button>
      {del && (
        <ConfirmDialog title="Excluir ciclo" message={`Excluir "${del.name}"?`} confirmLabel="Excluir" danger
          onConfirm={() => { removeCycle(del.id); setDel(null) }} onClose={() => setDel(null)} />
      )}
    </div>
  )
}

function ContaTab({ profile, updateProfile, removeProfile, navigate }) {
  const { exportData, importData } = useProfile()
  const [name, setName] = useState(profile?.name ?? '')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [saved, setSaved] = useState(false)
  const [err, setErr] = useState('')
  const [del, setDel] = useState(false)
  const fileRef = useRef(null)
  const [pending, setPending] = useState(null) // payload aguardando confirmação
  const [importMsg, setImportMsg] = useState('')
  const [importOk, setImportOk] = useState(false)

  function save() {
    if (!name.trim()) { setErr('O nome não pode ficar vazio.'); return }
    if (pw && pw !== pw2) { setErr('As senhas não coincidem.'); return }
    const patch = { name: name.trim() }
    if (pw) patch.password = pw
    updateProfile(profile.id, patch)
    setErr(''); setPw(''); setPw2(''); setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  function doExport() {
    const payload = exportData()
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const stamp = new Date().toISOString().slice(0, 10)
    a.href = url
    a.download = `ciclo-de-estudos-${(profile?.name || 'perfil').replace(/\s+/g, '-')}-${stamp}.json`
    document.body.appendChild(a); a.click(); a.remove()
    URL.revokeObjectURL(url)
  }

  function onPickFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // permite reescolher o mesmo arquivo depois
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        setPending(JSON.parse(reader.result))
        setImportMsg(''); setImportOk(false)
      } catch {
        setImportMsg('Arquivo inválido: não é um JSON legível.'); setImportOk(false)
      }
    }
    reader.onerror = () => { setImportMsg('Não foi possível ler o arquivo.'); setImportOk(false) }
    reader.readAsText(file)
  }

  function confirmImport() {
    const res = importData(pending)
    setPending(null)
    setImportOk(!!res.ok)
    setImportMsg(res.ok ? 'Dados importados com sucesso.' : (res.error || 'Falha ao importar.'))
    setTimeout(() => setImportMsg(''), 3500)
  }

  return (
    <div className="set-grid">
      <div className="card set-card">
        <h3>Perfil e conta</h3>
        <p className="set-sub">Gerencie suas informações pessoais.</p>

        <div className="set-field">
          <label className="field-label">Nome do usuário</label>
          <input className="field" value={name} onChange={(e) => { setName(e.target.value); setErr('') }} />
        </div>
        <div className="set-field">
          <label className="field-label">Nova senha (opcional)</label>
          <div className="field-icon">
            <Lock size={17} />
            <input className="field" type="password" value={pw} onChange={(e) => { setPw(e.target.value); setErr('') }} placeholder="Digite uma nova senha" />
          </div>
        </div>
        <div className="set-field">
          <label className="field-label">Confirmar nova senha</label>
          <div className="field-icon">
            <Lock size={17} />
            <input className="field" type="password" value={pw2} onChange={(e) => { setPw2(e.target.value); setErr('') }} placeholder="Confirme a nova senha" />
          </div>
        </div>

        {err && <p className="auth-error">{err}</p>}

        <button className="btn btn-primary btn-block" style={{ marginTop: 8 }} onClick={save}>Salvar alterações</button>
        {saved && <p className="saved-pill" style={{ marginTop: 10, justifyContent: 'center', display: 'flex' }}><CheckCircle2 size={14} /> Alterações salvas</p>}
      </div>

      <div className="card set-card">
        <h3>Backup de dados</h3>
        <p className="set-sub">Exporte seus ciclos, sessões, observações e configurações para um arquivo, ou restaure a partir de um backup. Faça isso de vez em quando para não perder nada e para levar seus dados a outro computador.</p>
        <div className="row gap-12" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={doExport}><Download size={16} /> Exportar dados (JSON)</button>
          <button className="btn btn-outline" onClick={() => fileRef.current?.click()}><Upload size={16} /> Importar dados</button>
          <input ref={fileRef} type="file" accept=".json,application/json" onChange={onPickFile} style={{ display: 'none' }} />
        </div>
        {importMsg && (
          <p className={importOk ? 'saved-pill' : 'auth-error'} style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
            {importOk && <CheckCircle2 size={14} />} {importMsg}
          </p>
        )}
        <p className="set-sub" style={{ marginTop: 12, marginBottom: 0 }}>
          A importação substitui os dados <strong>deste</strong> perfil pelos do arquivo.
        </p>
      </div>

      <div className="card set-card">
        <h3>Zona de risco</h3>
        <p className="set-sub">Ações irreversíveis relacionadas ao seu perfil.</p>
        <div className="danger-zone">
          <div className="dz-label">
            <strong>Apagar este perfil</strong>
            <small>Esta ação não pode ser desfeita. Todos os ciclos e registros serão perdidos.</small>
          </div>
          <button className="btn btn-danger" onClick={() => setDel(true)}><Trash2 size={15} /> Apagar</button>
        </div>
      </div>

      {pending && (
        <ConfirmDialog
          title="Importar dados"
          message="Isto vai substituir os ciclos, sessões, observações e configurações deste perfil pelos do arquivo selecionado. Deseja continuar?"
          confirmLabel="Importar e substituir" danger
          onConfirm={confirmImport}
          onClose={() => setPending(null)}
        />
      )}

      {del && (
        <ConfirmDialog
          title="Apagar perfil" danger confirmLabel="Apagar perfil"
          message={`Tem certeza que deseja apagar o perfil "${profile?.name}"? Todos os ciclos e registros de estudo serão permanentemente removidos.`}
          onConfirm={async () => { await removeProfile(profile.id); navigate('/') }}
          onClose={() => setDel(false)}
        />
      )}
    </div>
  )
}

