import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Pencil, Trash2, GripVertical, CheckCircle2, Sparkles, Palette } from 'lucide-react'
import { useProfile } from '../lib/ProfileContext.jsx'
import { PALETTE, CYCLE_ICONS, FREQUENCIES, uid } from '../lib/helpers.js'
import Icon from '../components/Icon.jsx'
import Modal from '../components/Modal.jsx'
import NumberField from '../components/NumberField.jsx'
import './cycles.css'

// Distribui as sessões das matérias de forma intercalada (round-robin),
// para que repetições da mesma matéria fiquem espalhadas pelo ciclo.
function buildOrder(subjects) {
  const pools = subjects.map((s) => ({ id: s.id, left: s.sessions }))
  const order = []
  let remaining = pools.reduce((a, p) => a + p.left, 0)
  while (remaining > 0) {
    for (const p of pools) {
      if (p.left > 0) { order.push(p.id); p.left--; remaining-- }
    }
  }
  return order
}

export default function CreateCycle() {
  const { cycles, saveCycle } = useProfile()
  const navigate = useNavigate()
  const { id } = useParams()
  const editing = cycles.find((c) => c.id === id)

  const [name, setName] = useState(editing?.name ?? '')
  const [icon, setIcon] = useState(editing?.icon ?? 'BookOpen')
  const [color, setColor] = useState(editing?.color ?? PALETTE[0])
  const [frequency, setFrequency] = useState(editing?.frequency ?? 'Semanalmente')
  const [totalSessions, setTotalSessions] = useState(editing?.totalSessions ?? 10)
  const [subjects, setSubjects] = useState(editing?.subjects ?? [])
  const [order, setOrder] = useState(editing?.order ?? [])
  const [modal, setModal] = useState(null) // {mode:'add'|'edit', subject}

  const used = useMemo(() => subjects.reduce((a, s) => a + s.sessions, 0), [subjects])

  // Regenera a ordem sempre que a composição de sessões mudar.
  const sig = subjects.map((s) => `${s.id}:${s.sessions}`).join('|')
  const lastSig = useRef(editing ? subjects.map((s) => `${s.id}:${s.sessions}`).join('|') : null)
  useEffect(() => {
    if (sig !== lastSig.current) {
      setOrder(buildOrder(subjects))
      lastSig.current = sig
    }
  }, [sig, subjects])

  const subjectById = (sid) => subjects.find((s) => s.id === sid)

  // ----- arrastar para reordenar (ao vivo: os blocos se ajustam enquanto move) -----
  const fromRef = useRef(null)
  const [dragPos, setDragPos] = useState(null)
  function onDragStart(i) { fromRef.current = i; setDragPos(i) }
  function onDragEnter(i) {
    const from = fromRef.current
    if (from == null || from === i) return
    setOrder((cur) => {
      const next = [...cur]
      const [moved] = next.splice(from, 1)
      next.splice(i, 0, moved)
      return next
    })
    fromRef.current = i
    setDragPos(i)
  }
  function onDragEnd() { fromRef.current = null; setDragPos(null) }

  // ----- salvar -----
  const complete = name.trim() && subjects.length > 0 && used === totalSessions
  function handleSave() {
    if (!complete) return
    saveCycle({
      id: editing?.id ?? uid('ciclo'),
      name: name.trim(), icon, color, frequency, totalSessions,
      subjects, order, active: editing?.active ?? true,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
      // preserva o progresso de rodada ao editar; começa em 0 ao criar.
      // (assim adicionar/remover matéria não embaralha a rodada em andamento)
      roundBaseLogs: editing?.roundBaseLogs ?? 0,
      completedRounds: editing?.completedRounds ?? 0,
    })
    navigate('/app/ciclos')
  }

  return (
    <div>
      <div className="page-head row gap-12">
        <button className="auth-back" style={{ position: 'static' }} onClick={() => navigate('/app/ciclos')}>
          <ArrowLeft size={18} />
        </button>
        <h1 style={{ fontSize: 26 }}>{editing ? 'Editar ciclo de estudos' : 'Criar ciclo de estudos'}</h1>
      </div>

      <div className="create-grid">
        {/* Coluna 1 — informações */}
        <div className="card card-pad create-col">
          <h2>1. Informações do ciclo</h2>
          <p className="col-sub">Defina o nome, o visual e o tamanho do ciclo.</p>

          <div className="create-section">
            <label className="field-label">Nome do ciclo (curso/concurso)</label>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Concurso da Saúde" />
          </div>

          <div className="create-section">
            <label className="field-label">Ícone e cor</label>
            <div className="icon-picker">
              {CYCLE_ICONS.map((ic) => (
                <button key={ic} className={icon === ic ? 'sel' : ''} onClick={() => setIcon(ic)} title={ic}>
                  <Icon name={ic} size={20} />
                </button>
              ))}
            </div>
            <div className="color-picker">
              {PALETTE.map((c) => (
                <button key={c} className={color === c ? 'sel' : ''} style={{ background: c }} onClick={() => setColor(c)} />
              ))}
              <label className="color-custom" title="Escolher outra cor">
                <Palette size={15} />
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
              </label>
            </div>
          </div>

          <div className="create-section">
            <label className="field-label">Quantidade total de sessões</label>
            <NumberField className="field" value={totalSessions} min={1} onChange={setTotalSessions} />
            <div className="limit-row">
              <span className={used === totalSessions ? 'limit-ok' : used > totalSessions ? 'limit-over' : 'limit-under'}>
                {used} de {totalSessions} sessões
              </span>
              {used === totalSessions
                ? <span className="limit-ok"><CheckCircle2 size={14} /> Limite atingido</span>
                : used > totalSessions
                  ? <span className="limit-over">Excedeu em {used - totalSessions}</span>
                  : <span className="limit-under">Faltam {totalSessions - used}</span>}
            </div>
            <div className="progress" style={{ marginTop: 8 }}>
              <span style={{ width: Math.min(100, (used / totalSessions) * 100) + '%' }} />
            </div>
          </div>

          <div className="create-section">
            <label className="field-label">Frequência</label>
            <select className="field" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              {FREQUENCIES.map((f) => <option key={f}>{f}</option>)}
            </select>
          </div>
        </div>

        {/* Coluna 2 — matérias */}
        <div className="card card-pad create-col">
          <h2>2. Matérias e sessões</h2>
          <p className="col-sub">Adicione as matérias e defina quantas sessões deseja para cada uma.</p>

          {subjects.map((s) => (
            <div key={s.id} className="subj-item">
              <span className="subj-bar" style={{ background: s.color }} />
              <span className="subj-name">{s.name}</span>
              <span className="subj-count">{s.sessions} {s.sessions === 1 ? 'sessão' : 'sessões'}</span>
              <button className="icon-btn" onClick={() => setModal({ mode: 'edit', subject: s })}><Pencil size={15} /></button>
              <button className="icon-btn del" onClick={() => setSubjects(subjects.filter((x) => x.id !== s.id))}><Trash2 size={15} /></button>
            </div>
          ))}

          <button className="add-subj" onClick={() => setModal({ mode: 'add' })}>
            <Plus size={17} /> Adicionar matéria
          </button>
        </div>

        {/* Coluna 3 — ordem */}
        <div className="card card-pad create-col">
          <h2>3. Ordem das sessões</h2>
          <p className="col-sub">Organize livremente a ordem das sessões dentro do seu ciclo.</p>

          {order.length === 0 && <p className="dim" style={{ fontSize: 13 }}>Adicione matérias para gerar a ordem.</p>}

          {order.map((sid, i) => {
            const s = subjectById(sid)
            if (!s) return null
            return (
              <div
                key={i}
                className={'order-item' + (dragPos === i ? ' dragging' : '')}
                draggable
                onDragStart={() => onDragStart(i)}
                onDragEnter={() => onDragEnter(i)}
                onDragOver={(e) => e.preventDefault()}
                onDragEnd={onDragEnd}
              >
                <span className="order-num">{i + 1}</span>
                <span className="order-name">
                  <span className="dot" style={{ background: s.color }} />
                  {s.name}
                </span>
                <span className="order-grip"><GripVertical size={17} /></span>
              </div>
            )
          })}

          {complete && (
            <div className="create-done">
              <Sparkles size={17} />
              <span><strong>Perfeito!</strong> Você definiu {totalSessions} sessões. Seu ciclo está completo. 🎉</span>
            </div>
          )}
        </div>
      </div>

      <div className="create-foot">
        <button className="btn btn-outline" onClick={() => navigate('/app/ciclos')}>Cancelar</button>
        <button className="btn btn-primary" disabled={!complete} onClick={handleSave}>
          {editing ? 'Salvar alterações' : 'Criar ciclo'}
        </button>
      </div>

      {modal && (
        <SubjectModal
          mode={modal.mode}
          subject={modal.subject}
          onClose={() => setModal(null)}
          onSave={(subj) => {
            if (modal.mode === 'add') setSubjects([...subjects, subj])
            else setSubjects(subjects.map((x) => (x.id === subj.id ? subj : x)))
            setModal(null)
          }}
        />
      )}
    </div>
  )
}

function SubjectModal({ mode, subject, onClose, onSave }) {
  const [name, setName] = useState(subject?.name ?? '')
  const [sessions, setSessions] = useState(subject?.sessions ?? 1)
  const [color, setColor] = useState(subject?.color ?? PALETTE[Math.floor(Math.random() * PALETTE.length)])

  function save() {
    if (!name.trim()) return
    onSave({ id: subject?.id ?? uid('mat'), name: name.trim(), sessions: Math.max(1, sessions), color })
  }

  return (
    <Modal title={mode === 'add' ? 'Adicionar matéria' : 'Editar matéria'} onClose={onClose} width={420}>
      <label className="field-label">Nome da matéria</label>
      <input className="field" autoFocus value={name} onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && save()} placeholder="Ex.: Anatomia" />

      <label className="field-label" style={{ marginTop: 16 }}>Quantidade de sessões</label>
      <NumberField className="field" value={sessions} min={1} onChange={setSessions} />

      <label className="field-label" style={{ marginTop: 16 }}>Cor</label>
      <div className="color-picker">
        {PALETTE.map((c) => (
          <button key={c} className={color === c ? 'sel' : ''} style={{ background: c }} onClick={() => setColor(c)} />
        ))}
        <label className="color-custom" title="Escolher outra cor">
          <Palette size={15} />
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        </label>
      </div>

      <div className="row gap-12" style={{ justifyContent: 'flex-end', marginTop: 22 }}>
        <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={save}>{mode === 'add' ? 'Adicionar' : 'Salvar'}</button>
      </div>
    </Modal>
  )
}
