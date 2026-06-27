// Processo principal do Electron. Carrega o app web (build do Vite) numa janela
// nativa. Em produção lê de dist/index.html (roteamento por hash + base "./",
// então funciona via file://). Links externos abrem no navegador padrão.
const { app, BrowserWindow, shell } = require('electron')
const path = require('path')

// Necessário para as notificações aparecerem com o nome do app no Windows.
if (process.platform === 'win32') app.setAppUserModelId('com.davisilva.ciclodeestudos')

const isDev = !app.isPackaged

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'Ciclo de Estudos',
    backgroundColor: '#f3f2f8',
    autoHideMenuBar: true, // esconde a barra de menu do Electron
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false, // mantém o cronômetro e o sino rodando minimizado
    },
  })

  // Abrir links externos (ex.: políticas, emails) no navegador, não na janela.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http')) shell.openExternal(url)
    return { action: 'deny' }
  })

  if (isDev) {
    win.loadURL('http://localhost:5173')
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
