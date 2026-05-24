import { create } from 'zustand'
import { DEFAULT_SETTINGS, GoogleTask, Settings, TaskList, UserProfile } from './types'

type AuthStatus = 'unauthenticated' | 'authenticating' | 'authenticated'

interface AppState {
  authStatus: AuthStatus
  userProfile: UserProfile | null
  taskLists: TaskList[]
  tasks: GoogleTask[]
  selectedListIds: string[]      // empty = all selected
  isSyncingTasks: boolean
  lastSyncedAt: Date | null
  settings: Settings
  isSettingsOpen: boolean

  setAuthStatus: (status: AuthStatus) => void
  setUserProfile: (profile: UserProfile | null) => void
  setTaskLists: (lists: TaskList[]) => void
  setTasks: (tasks: GoogleTask[]) => void
  setSelectedListIds: (ids: string[]) => void
  toggleListId: (id: string) => void
  setIsSyncingTasks: (syncing: boolean) => void
  setLastSyncedAt: (date: Date) => void
  updateSettings: (patch: Partial<Settings>) => void
  setIsSettingsOpen: (open: boolean) => void
}

export const useAppStore = create<AppState>((set) => ({
  authStatus: 'unauthenticated',
  userProfile: null,
  taskLists: [],
  tasks: [],
  selectedListIds: [],
  isSyncingTasks: false,
  lastSyncedAt: null,
  settings: DEFAULT_SETTINGS,
  isSettingsOpen: false,

  setAuthStatus: (authStatus) => set({ authStatus }),
  setUserProfile: (userProfile) => set({ userProfile }),
  setTaskLists: (taskLists) => set({ taskLists }),
  setTasks: (tasks) => set({ tasks }),
  setSelectedListIds: (selectedListIds) => set({ selectedListIds }),
  toggleListId: (id) =>
    set((state) => {
      // Empty means "all selected". Toggling transitions to explicit selection.
      const allIds = state.taskLists.map((l) => l.id)
      const current = state.selectedListIds.length === 0 ? allIds : state.selectedListIds
      const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id]
      // If all are selected, collapse back to empty (= all)
      return { selectedListIds: next.length === allIds.length ? [] : next }
    }),
  setIsSyncingTasks: (isSyncingTasks) => set({ isSyncingTasks }),
  setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),
  updateSettings: (patch) =>
    set((state) => ({ settings: { ...state.settings, ...patch } })),
  setIsSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),
}))
