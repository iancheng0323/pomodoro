import { useEffect, useCallback } from 'react'
import { useTimerStore } from '../store/useTimerStore'
import { useAppStore } from '../store/useAppStore'
import { Phase } from '../store/types'
import { ipcSend, useIpcOn } from './useIpc'

export function useTimer() {
  const { phase, status, remaining, totalDuration, activeTask, setTick, setStatus, setPhase, setDuration, incrementFocusSessions, completedFocusSessions } = useTimerStore()
  const settings = useAppStore((s) => s.settings)

  useIpcOn<number>('timer:tick', useCallback((r) => setTick(r), [setTick]))
  useIpcOn<void>('timer:started', useCallback(() => setStatus('running'), [setStatus]))
  useIpcOn<void>('timer:paused', useCallback(() => setStatus('paused'), [setStatus]))
  useIpcOn<void>('timer:reset', useCallback(() => setStatus('idle'), [setStatus]))

  useIpcOn<void>('timer:complete', useCallback(() => {
    if (phase === 'focus') {
      incrementFocusSessions()
      const next = completedFocusSessions % 4 === 3 ? 'longBreak' : 'shortBreak'
      const dur = next === 'longBreak' ? settings.longBreakDuration : settings.shortBreakDuration
      setPhase(next)
      setDuration(dur * 60)
      setStatus('idle')
      if (settings.autoStartBreaks) {
        ipcSend('timer:start', dur * 60, next)
      }
    } else {
      setPhase('focus')
      setDuration(settings.focusDuration * 60)
      setStatus('idle')
      if (settings.autoStartPomodoros) {
        ipcSend('timer:start', settings.focusDuration * 60, 'focus')
      }
    }
  }, [phase, completedFocusSessions, settings, incrementFocusSessions, setPhase, setDuration, setStatus]))

  const start = useCallback(() => {
    ipcSend('timer:start', remaining, phase)
  }, [remaining, phase])

  const pause = useCallback(() => {
    ipcSend('timer:pause')
  }, [])

  const reset = useCallback(() => {
    const dur = phase === 'focus'
      ? settings.focusDuration
      : phase === 'shortBreak'
        ? settings.shortBreakDuration
        : settings.longBreakDuration
    ipcSend('timer:reset')
    setDuration(dur * 60)
    setStatus('idle')
  }, [phase, settings, setDuration, setStatus])

  const skip = useCallback(() => {
    ipcSend('timer:pause')
    if (phase === 'focus') {
      const next: Phase = completedFocusSessions % 4 === 3 ? 'longBreak' : 'shortBreak'
      const dur = next === 'longBreak' ? settings.longBreakDuration : settings.shortBreakDuration
      setPhase(next)
      setDuration(dur * 60)
    } else {
      setPhase('focus')
      setDuration(settings.focusDuration * 60)
    }
    setStatus('idle')
  }, [phase, completedFocusSessions, settings, setPhase, setDuration, setStatus])

  const switchPhase = useCallback((newPhase: Phase) => {
    ipcSend('timer:pause')
    const dur = newPhase === 'focus'
      ? settings.focusDuration
      : newPhase === 'shortBreak'
        ? settings.shortBreakDuration
        : settings.longBreakDuration
    setPhase(newPhase)
    setDuration(dur * 60)
    setStatus('idle')
  }, [settings, setPhase, setDuration, setStatus])

  const progress = totalDuration > 0 ? 1 - remaining / totalDuration : 0

  return { phase, status, remaining, totalDuration, activeTask, progress, start, pause, reset, skip, switchPhase }
}
