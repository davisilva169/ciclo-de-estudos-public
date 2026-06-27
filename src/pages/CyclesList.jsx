import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, MoreVertical, Pencil, Trash2, CalendarDays, BookMarked } from 'lucide-react'
import { useProfile } from '../lib/ProfileContext.jsx'
import { cycleProgress } from '../lib/stats.js'
import Icon from '../components/Icon.jsx'
import { ConfirmDialog } from '../components/Modal.jsx'
import './cycles.css'

export default function CyclesList() {
  const { cycles, logs, removeCycle } = useProfile()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(null)
  const [confirmDel, setConfirmDel] = useState(null)

  return (
    <div onClick={() => setMenuOpen(null)}>
      <div className="page-head row between" style={{ alignItems: 'flex-start' }}>
        <div>
          <h1>Meus ciclos</h1>
          <p>Aqui estão todos os ciclos de estudos que você criou.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/app/ciclos/novo')}>
          <Plus size={18} /> Criar ciclo de estudos
        </button>
      </div>

      {cycles.length === 0 ? (
        <div className="card card-pad empty" style={{ maxWidth: 760 }}>
          <div className="empty-ic"><BookMarked size={34} /></div>
          <h3>Você ainda não tem ciclos</h3>
          <p>Monte seu primeiro plano de estudos para começar a registrar suas sessões.</p>
          <button className="btn btn-primary" onClick={() => navigate('/app/ciclos/novo')}>
            <Plus size={18} /> Criar ciclo de estudos
          </button>
        </div>
      ) : (
        <div className="cycle-grid">
          {cycles.map((c) => {
            const prog = cycleProgress(c, logs)
            const shown = c.subjects.slice(0, 3)
            const extra = c.subjects.length - shown.length
            return (
              <div key={c.id} className="card cycle-card">
                <div className="cycle-card-top">
                  <div className="cycle-ic" style={{ background: c.color + '22', color: c.color }}>
                    <Icon name={c.icon} size={26} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row gap-8">
                      <h3>{c.name}</h3>
                      {c.active !== false && <span className="badge badge-green">Ativo</span>}
                    </div>
                    <div className="cc-meta">
                      <span>{c.subjects.length} matérias</span>
                      <span className="sep">•</span>
                      <span>{c.totalSessions} sessões</span>
                    </div>
                    <div className="cc-meta">
                      <CalendarDays size={14} />
                      Criado em {new Date(c.createdAt).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                  <div className="cc-menu" onClick={(e) => e.stopPropagation()}>
                    <button className="cc-menu-btn" onClick={() => setMenuOpen(menuOpen === c.id ? null : c.id)}>
                      <MoreVertical size={18} />
                    </button>
                    {menuOpen === c.id && (
                      <div className="cc-menu-pop">
                        <button onClick={() => navigate('/app/ciclos/editar/' + c.id)}><Pencil size={15} /> Editar</button>
                        <button className="danger" onClick={() => { setConfirmDel(c); setMenuOpen(null) }}>
                          <Trash2 size={15} /> Excluir
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="cc-label">Matérias incluídas</div>
                <div className="chips">
                  {shown.map((s) => <span key={s.id} className="chip">{s.name}</span>)}
                  {extra > 0 && <span className="chip chip-more">+{extra}</span>}
                </div>

                <div className="progress" style={{ marginTop: 16 }}><span style={{ width: prog.pct + '%' }} /></div>
                <div className="cc-progress-row">
                  <span className="muted" style={{ fontSize: 13 }}>
                    {prog.rounds > 0 ? `Rodada ${prog.rounds + 1} · ` : ''}{prog.done}/{prog.total} sessões
                  </span>
                  <span className="cc-pct">{prog.pct}% concluído</span>
                </div>
              </div>
            )
          })}

          <button className="cycle-add" onClick={() => navigate('/app/ciclos/novo')}>
            <strong><Plus size={18} /> Criar novo ciclo de estudos</strong>
            <small>Monte um novo plano de estudos do zero.</small>
          </button>
        </div>
      )}

      {confirmDel && (
        <ConfirmDialog
          title="Excluir ciclo"
          message={`Tem certeza que deseja excluir "${confirmDel.name}"? As sessões já registradas no histórico serão mantidas.`}
          confirmLabel="Excluir" danger
          onConfirm={() => { removeCycle(confirmDel.id); setConfirmDel(null) }}
          onClose={() => setConfirmDel(null)}
        />
      )}
    </div>
  )
}
