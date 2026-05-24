import { useCallback } from 'react'
import { useAppStore } from '../store/useAppStore'
import { ipcInvoke } from './useIpc'
import { GoogleTask, TaskList } from '../store/types'

export function useGoogleTasks() {
  const { setTasks, setTaskLists, setIsSyncingTasks, setLastSyncedAt, selectedListIds, taskLists } = useAppStore()

  const syncAll = useCallback(async () => {
    setIsSyncingTasks(true)
    try {
      // Fetch lists first
      const lists = await ipcInvoke<TaskList[]>('tasks:listLists')
      setTaskLists(lists)

      // Determine which list IDs to fetch
      const stored = useAppStore.getState().selectedListIds
      const listsToFetch = stored.length > 0 ? lists.filter((l) => stored.includes(l.id)) : lists

      const tasks = await ipcInvoke<GoogleTask[]>('tasks:list', listsToFetch)
      setTasks(tasks)
      setLastSyncedAt(new Date())
    } catch (err) {
      console.error('Failed to sync tasks:', err)
    } finally {
      setIsSyncingTasks(false)
    }
  }, [setTasks, setTaskLists, setIsSyncingTasks, setLastSyncedAt])

  // Re-fetch tasks when selected lists change (lists already loaded)
  const syncTasks = useCallback(async () => {
    setIsSyncingTasks(true)
    try {
      const lists = useAppStore.getState().taskLists
      const stored = useAppStore.getState().selectedListIds
      const listsToFetch = stored.length > 0 ? lists.filter((l) => stored.includes(l.id)) : lists
      const tasks = await ipcInvoke<GoogleTask[]>('tasks:list', listsToFetch)
      setTasks(tasks)
      setLastSyncedAt(new Date())
    } catch (err) {
      console.error('Failed to sync tasks:', err)
    } finally {
      setIsSyncingTasks(false)
    }
  }, [setTasks, setIsSyncingTasks, setLastSyncedAt])

  const markComplete = useCallback(async (taskId: string, taskListId: string) => {
    try {
      await ipcInvoke('tasks:complete', { taskId, taskListId })
      useAppStore.getState().setTasks(
        useAppStore.getState().tasks.filter((t) => t.id !== taskId)
      )
    } catch (err) {
      console.error('Failed to mark task complete:', err)
    }
  }, [])

  return { syncAll, syncTasks, markComplete }
}
