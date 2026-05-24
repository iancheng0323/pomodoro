import { useEffect, useCallback } from 'react'
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { useTimerStore } from '../store/useTimerStore'
import { useIpcOn, ipcInvoke } from '../hooks/useIpc'
import { useTimer } from '../hooks/useTimer'
import { useGoogleTasks } from '../hooks/useGoogleTasks'
import { GoogleTask, Settings, TaskList, UserProfile } from '../store/types'
import Toolbar from './Toolbar'
import TaskPanel from './TaskPanel/TaskPanel'
import TimerPanel from './TimerPanel/TimerPanel'
import SettingsModal from './Settings/SettingsModal'
import styles from './App.module.css'

export default function App() {
  const [draggingTask, setDraggingTask] = useState<GoogleTask | null>(null)
  const { setAuthStatus, setUserProfile, setTasks, setTaskLists, setSelectedListIds, updateSettings, isSettingsOpen } = useAppStore()
  const { setActiveTask, setDuration, setPhase } = useTimerStore()
  const { syncAll } = useGoogleTasks()
  useTimer()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  // Listen for auth events from main process
  useIpcOn<UserProfile>('auth:success', useCallback((profile) => {
    setAuthStatus('authenticated')
    setUserProfile(profile)
    // Fetch tasks immediately after login — don't rely on TaskPanel's effect
    // which fires on authStatus change but may race with authClient being set.
    syncAll()
  }, [setAuthStatus, setUserProfile, syncAll]))

  useIpcOn<string>('auth:error', useCallback((_err) => {
    // Reset to unauthenticated so the user can try again
    setAuthStatus('unauthenticated')
  }, [setAuthStatus]))

  useIpcOn<void>('auth:logout', useCallback(() => {
    setAuthStatus('unauthenticated')
    setUserProfile(null)
    setTasks([])
    setTaskLists([])
    setSelectedListIds([])
  }, [setAuthStatus, setUserProfile, setTasks, setTaskLists, setSelectedListIds]))

  // Load persisted settings on mount
  useEffect(() => {
    ipcInvoke<{ settings: Settings & { selectedListIds: string[] }; profile: UserProfile | null; taskLists: TaskList[]; tasks: GoogleTask[]; taskError: string | null }>('app:init')
      .then(({ settings, profile, taskLists, tasks, taskError }) => {
        updateSettings(settings)
        setSelectedListIds(settings.selectedListIds ?? [])
        if (profile) {
          setAuthStatus('authenticated')
          setUserProfile(profile)
        }
        setTaskLists(taskLists)
        setTasks(tasks)
        setDuration(settings.focusDuration * 60)
        if (taskError) {
          console.error('[app:init] task error from main:', taskError)
        }
      })
      .catch(() => {})
  }, [])

  function handleDragStart(event: DragStartEvent) {
    const task = event.active.data.current?.task as GoogleTask | undefined
    if (task) setDraggingTask(task)
  }

  function handleDragEnd(event: DragEndEvent) {
    setDraggingTask(null)
    if (event.over?.id === 'clock-drop-zone' && event.active.data.current?.task) {
      const task = event.active.data.current.task as GoogleTask
      setActiveTask(task)
      // Reset timer to focus phase for the dropped task
      const settings = useAppStore.getState().settings
      setPhase('focus')
      setDuration(settings.focusDuration * 60)
    }
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className={styles.app}>
        <Toolbar />
        <div className={styles.panels}>
          <TaskPanel />
          <TimerPanel />
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {draggingTask && (
          <TaskPill title={draggingTask.title} />
        )}
      </DragOverlay>
      {isSettingsOpen && <SettingsModal />}
    </DndContext>
  )
}

function TaskPill({ title }: { title: string }) {
  return (
    <div style={{
      background: 'var(--color-surface-raised)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-pill)',
      padding: '6px 14px',
      fontSize: 13,
      fontWeight: 500,
      color: 'var(--color-text-primary)',
      boxShadow: 'var(--shadow-md)',
      whiteSpace: 'nowrap',
      maxWidth: 240,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      pointerEvents: 'none',
    }}>
      {title}
    </div>
  )
}
