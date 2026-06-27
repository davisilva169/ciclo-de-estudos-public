# Ciclo de Estudos

App de desktop **local-first** para organizar estudos pelo método do **ciclo de
estudos**: você monta um ciclo com suas matérias, define quantas sessões cada
uma tem, e o app guia sua rotina com cronômetro pomodoro, plano do dia,
calendário e estatísticas. Quando você completa todas as sessões, o ciclo
**reinicia sozinho** para a próxima rodada.

Esta é a **versão pública e 100% local**: não tem login nem nuvem. Todos os seus
dados ficam no seu computador. Simples, privado e funciona offline.

> Feito com React + Vite e empacotado como app de desktop com Electron.

---

## ✨ Funcionalidades

- **Ciclos de estudo** com matérias, cores e número de sessões por matéria.
- **Cronômetro pomodoro** (25/5, 50/10, 90/20) que conta em tempo real mesmo com
  o app em segundo plano, toca um sino e mostra uma notificação ao fim de cada
  fase (estudo → pausa → próxima matéria).
- **Reinício automático do ciclo**: ao completar todas as sessões, começa uma
  nova rodada — e a contagem de cada matéria zera para a rodada nova.
- **Plano do dia** com horários e a sessão atual em destaque.
- **Progresso por tempo estudado** (não por sessões "apertadas"), com meta
  diária por dia da semana.
- **Calendário** com histórico de sessões, edição/remoção e feriados nacionais.
- **Estatísticas** com gráficos de tempo estudado e metas batidas.
- **Observações por matéria** ("onde você parou").
- **Sons ambientes** (branco, cinza, marrom, chuva).
- **Múltiplos perfis** no mesmo computador, com senha opcional por perfil.
- **Exportar/Importar** os dados em um arquivo `.json` (backup e migração entre
  computadores).
- **Tema** e layout pensados para uso diário.

---

## 🚀 Como usar (usuário final)

Baixe o instalador mais recente na página de **[Releases](../../releases)** e
rode o `Ciclo de Estudos Setup ...exe`. Os dados ficam salvos no seu computador.

Para fazer backup ou levar os dados para outra máquina:
**Configurações → Perfil → Backup de dados → Exportar** (e **Importar** no outro
computador).

---

## 🛠️ Rodar a partir do código

Pré-requisitos: **Node.js 18+**.

```bash
# instalar dependências
npm install

# rodar no navegador (desenvolvimento)
npm run dev

# gerar a versão web otimizada (em dist/)
npm run build

# rodar como app de desktop (Electron)
npm run electron

# gerar o instalador .exe (Windows) — saída em release/
npm run dist
```

Detalhes do empacotamento desktop estão em [`DESKTOP.md`](./DESKTOP.md).

---

## 🧩 Tecnologias

- **React 18 + Vite** (SPA, hash routing)
- **Electron** (empacotamento desktop / `.exe`)
- **Recharts** (gráficos) e **lucide-react** (ícones)
- **Vitest** (testes) — `npm test`
- Persistência em **localStorage**, atrás de uma camada (`src/lib/storage.js`)
  fácil de trocar no futuro.

---

## 📁 Estrutura

```
src/
├── main.jsx, App.jsx          # entrada e rotas
├── components/                # Sidebar, Modal, Icon, NumberField
├── pages/                     # ProfileSelect, CreateProfile, CyclesList,
│                              # CreateCycle, ExecuteCycle, Calendar,
│                              # Statistics, Settings
└── lib/
    ├── ProfileContext.jsx     # estado global (perfil, ciclos, logs, settings)
    ├── storage.js             # persistência (localStorage)
    ├── stats.js               # estatísticas + progresso de rodada
    ├── helpers.js             # utilidades (datas, formatação, paleta, etc.)
    ├── holidays.js            # feriados nacionais
    └── useAmbientNoise.js     # sons ambientes (Web Audio)
electron/                      # processo principal do Electron
```

---

## 🔒 Privacidade

Tudo é local. O app não envia nada para a internet e não coleta dados. Seus
ciclos, sessões e observações ficam apenas no seu computador.

---

## 📄 Licença

[MIT](./LICENSE) © 2026 Davi Silva
