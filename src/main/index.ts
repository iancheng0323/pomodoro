import { app, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { PomodoroTimer } from './timer'
import { getSettings, getStoredAuth, updateSettings } from './store'
import { login, restoreSession, logout } from './auth'
import { fetchTaskLists, listTasks, markTaskComplete } from './googleTasks'
import { TaskList } from '../shared/types'
import { notifyPhaseComplete } from './notifications'
import { OAuth2Client } from 'google-auth-library'
import { Phase } from '../shared/types'

let mainWindow: BrowserWindow | null = null
let timer: PomodoroTimer | null = null
let authClient: OAuth2Client | null = null
let activePhase: Phase = 'focus'

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 760,
    height: 560,
    minWidth: 600,
    minHeight: 480,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#F5F2EE',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  timer = new PomodoroTimer(mainWindow, () => {
    notifyPhaseComplete(activePhase)
  })

  mainWindow.webContents.openDevTools({ mode: 'detach' })
}

app.whenReady().then(async () => {
  // Restore auth before opening the window so app:init always has authClient ready
  authClient = await restoreSession().catch(() => null)
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ── IPC Handlers ──────────────────────────────────────────────────────────────

ipcMain.handle('app:init', async () => {
  const settings = getSettings()
  const stored = getStoredAuth()
  const profile = stored
    ? { email: stored.email, photoUrl: stored.photoUrl, displayName: stored.displayName }
    : null

  let taskLists: TaskList[] = []
  let tasks: unknown[] = []
  let taskError: string | null = null
  if (authClient && profile) {
    try {
      taskLists = await fetchTaskLists(authClient)
      console.log('[app:init] fetched', taskLists.length, 'lists:', taskLists.map(l => l.title))
      const listsToFetch = settings.selectedListIds.length > 0
        ? taskLists.filter((l) => settings.selectedListIds.includes(l.id))
        : taskLists
      tasks = await listTasks(authClient, listsToFetch)
      console.log('[app:init] fetched', (tasks as unknown[]).length, 'tasks')
    } catch (err: any) {
      const status = err?.response?.status ?? err?.code
      console.error('[app:init] task fetch failed (status=%s):', status, err?.message ?? err)
      taskError = `${status ?? 'error'}: ${err?.message ?? String(err)}`
      // 401/403 means the stored token lacks the tasks scope — force re-auth next time
      if (status === 401 || status === 403) {
        authClient = null
      }
    }
  }

  return { settings, profile, taskLists, tasks, taskError }
})

ipcMain.handle('auth:login', async () => {
  try {
    const { email, photoUrl, displayName, client } = await login()
    authClient = client
    mainWindow?.webContents.send('auth:success', { email, photoUrl, displayName })
  } catch (err) {
    console.error('Auth error:', err)
    mainWindow?.webContents.send('auth:error', String(err))
  }
})

ipcMain.handle('auth:logout', () => {
  logout()
  authClient = null
  mainWindow?.webContents.send('auth:logout')
})

ipcMain.handle('tasks:listLists', async () => {
  if (!authClient) return []
  return fetchTaskLists(authClient)
})

ipcMain.handle('tasks:list', async (_e, lists: TaskList[]) => {
  if (!authClient) return []
  return listTasks(authClient, lists)
})

ipcMain.handle('tasks:complete', async (_e, { taskId, taskListId }: { taskId: string; taskListId: string }) => {
  if (!authClient) return
  await markTaskComplete(authClient, taskListId, taskId)
})

ipcMain.handle('settings:update', (_e, patch: Record<string, unknown>) => {
  updateSettings(patch as any)
})

// Timer — note: start includes the current phase so main can fire the right notification
ipcMain.on('timer:start', (_e, durationSeconds: number, phase?: Phase) => {
  if (phase) activePhase = phase
  timer?.start(durationSeconds)
})

ipcMain.on('timer:pause', () => timer?.pause())
ipcMain.on('timer:reset', () => timer?.reset())
