# Gerar o `.exe` (app desktop)

O projeto já vem configurado com **Electron** (caminho mais simples para gerar
um `.exe`). No fim tem a alternativa **Tauri** (gera um `.exe` bem menor, porém
exige mais ferramentas).

---

## Opção A — Electron (já configurado, recomendado para começar)

### Pré-requisitos
- **Node.js 18+** instalado.
- Para gerar um `.exe` de Windows, o ideal é rodar **no Windows**. (No Mac/Linux
  dá, mas precisa de passos extras — veja "Em Mac/Linux" abaixo.)

### Passos
1. Na pasta do projeto:
   ```bash
   npm install
   ```
2. Gere o instalador:
   ```bash
   npm run dist
   ```
   Isso roda o build do app web e empacota com o electron-builder.

3. Os arquivos saem na pasta **`release/`**:
   - `Ciclo de Estudos Setup 0.1.0.exe` — **instalador** (cria atalho, permite
     escolher a pasta).
   - `Ciclo de Estudos 0.1.0.exe` — versão **portátil** (roda sem instalar).

Pronto — é só dar dois cliques no `.exe`.

> Dica: para um teste rápido sem gerar instalador (mais veloz), use
> `npm run dist:dir` — ele cria a pasta `release/win-unpacked/` com o
> `Ciclo de Estudos.exe` lá dentro.

### Ícone do app (opcional)
Por padrão usa o ícone do Electron. Para o seu:
1. Crie um `build/icon.ico` (256×256, formato `.ico`).
2. Rode `npm run dist` de novo. O electron-builder usa esse ícone
   automaticamente.

### Em Mac/Linux (gerar .exe de Windows)
O electron-builder consegue, mas precisa do **wine** instalado (no Mac:
`brew install --cask wine-stable`). É mais chato — se puder, gere o `.exe`
direto numa máquina Windows.

---

## Opção B — Tauri (`.exe` bem menor, ~5–10 MB)

O Electron embute o Chromium inteiro (instalador ~80 MB). O **Tauri** usa o
WebView do próprio Windows, então o `.exe` fica minúsculo. Em troca, precisa do
**Rust** e do **Microsoft C++ Build Tools** instalados.

Passos gerais (no Windows):
1. Instale o Rust: <https://rustup.rs> e os "Build Tools for Visual Studio"
   (workload "Desktop development with C++").
2. No projeto:
   ```bash
   npm install -D @tauri-apps/cli
   npx tauri init
   ```
   Na configuração do `tauri init`, aponte:
   - **frontend dist**: `../dist`
   - **dev server**: `http://localhost:5173`
   - comando de build do front: `npm run build`
3. Gere o app:
   ```bash
   npx tauri build
   ```
   O `.exe`/instalador sai em `src-tauri/target/release/`.

---

## Observações

- **Use o instalador, não a versão portátil**, para os dados persistirem bem.
  O `Ciclo de Estudos Setup ...exe` instala por usuário (sem precisar de admin) e
  guarda os dados em `%APPDATA%\Ciclo de Estudos`, que persiste entre aberturas.
  A versão **portátil** pode não guardar os dados de forma confiável entre
  execuções.
- Esta é a versão **pública e 100% local**: não há login nem nuvem. Todos os
  dados ficam no próprio computador. Para levar os dados a outra máquina (ou
  fazer um backup), use **Configurações → Perfil → Backup de dados → Exportar**,
  e **Importar** no outro computador.
