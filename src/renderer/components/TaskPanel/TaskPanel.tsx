import { useEffect } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { useGoogleTasks } from '../../hooks/useGoogleTasks'
import { ipcInvoke } from '../../hooks/useIpc'
import DraggableTaskItem from './DraggableTaskItem'
import styles from './TaskPanel.module.css'

export default function TaskPanel() {
  const { tasks, taskLists, selectedListIds, authStatus, toggleListId } = useAppStore()
  const { syncAll, syncTasks } = useGoogleTasks()

  // syncAll after auth:success is handled in App.tsx.
  // This effect only kicks in when authStatus becomes authenticated but taskLists
  // is still empty (e.g. app:init returned data before auth:success fires on restart).
  useEffect(() => {
    if (authStatus === 'authenticated' && taskLists.length === 0) {
      syncAll()
    }
  }, [authStatus])

  // Re-fetch tasks whenever the selection changes (skip on first empty-state render)
  useEffect(() => {
    if (authStatus === 'authenticated' && taskLists.length > 0) {
      syncTasks()
      // Persist selection
      ipcInvoke('settings:update', { selectedListIds }).catch(() => {})
    }
  }, [selectedListIds.join(',')])

  const incomplete = tasks.filter((t) => t.status !== 'completed')

  // Which list IDs are active (empty = all)
  const activeIds = selectedListIds.length === 0
    ? taskLists.map((l) => l.id)
    : selectedListIds

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.title}>Tasks</div>
      </div>

      {/* List selector */}
      {taskLists.length > 0 && (
        <div className={styles.listSelector}>
          {taskLists.map((list) => {
            const active = activeIds.includes(list.id)
            return (
              <button
                key={list.id}
                className={`${styles.listChip} ${active ? styles.listChipActive : ''}`}
                onClick={() => toggleListId(list.id)}
                title={list.title}
              >
                {list.title}
              </button>
            )
          })}
        </div>
      )}

      <div className={styles.list}>
        {incomplete.length === 0 ? (
          <div className={styles.emptyState}>
            {authStatus !== 'authenticated' ? (
              <>
                <div className={styles.emptyStateIcon}>☁️</div>
                <div>Connect Google Tasks</div>
                <div className={styles.connectHint}>
                  Use the button in the top bar to sign in
                </div>
              </>
            ) : taskLists.length === 0 ? (
              <>
                <div className={styles.emptyStateIcon}>⚠</div>
                <div>Could not load lists</div>
                <div className={styles.connectHint}>
                  Try signing out and signing in again to re-authorize
                </div>
              </>
            ) : (
              <>
                <div className={styles.emptyStateIcon}>✓</div>
                <div>No tasks in selected lists</div>
              </>
            )}
          </div>
        ) : (
          incomplete.map((task) => (
            <DraggableTaskItem key={task.id} task={task} />
          ))
        )}
      </div>
    </div>
  )
}
