import Store = require('electron-store')
import { DEFAULT_SETTINGS, Settings } from '../shared/types'

interface StoredSettings extends Settings {
  selectedListIds: string[]
}

interface StoredAuth {
  refreshToken: string
  email: string
  photoUrl: string
  displayName: string
}

const settingsStore = new Store<StoredSettings>({
  name: 'settings',
  defaults: { ...DEFAULT_SETTINGS, selectedListIds: [] },
})

const authStore = new Store<{ auth: StoredAuth | null }>({
  name: 'auth',
  defaults: { auth: null },
  encryptionKey: 'pomodoro-auth-v1',
})

export function getSettings(): StoredSettings {
  return {
    focusDuration: settingsStore.get('focusDuration'),
    shortBreakDuration: settingsStore.get('shortBreakDuration'),
    longBreakDuration: settingsStore.get('longBreakDuration'),
    autoStartBreaks: settingsStore.get('autoStartBreaks'),
    autoStartPomodoros: settingsStore.get('autoStartPomodoros'),
    soundEnabled: settingsStore.get('soundEnabled'),
    selectedListIds: settingsStore.get('selectedListIds') ?? [],
  }
}

export function updateSettings(patch: Partial<StoredSettings>) {
  for (const [key, value] of Object.entries(patch)) {
    settingsStore.set(key as keyof StoredSettings, value)
  }
}

export function getStoredAuth(): StoredAuth | null {
  return authStore.get('auth')
}

export function saveAuth(auth: StoredAuth) {
  authStore.set('auth', auth)
}

export function clearAuth() {
  authStore.set('auth', null)
}
