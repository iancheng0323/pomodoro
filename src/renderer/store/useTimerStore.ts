import { create } from 'zustand'
import { GoogleTask, Phase, TimerStatus } from './types'

interface TimerState {
  phase: Phase
  status: TimerStatus
  remaining: number
  totalDuration: number
  completedFocusSessions: number
  activeTask: GoogleTask | null

  setPhase: (phase: Phase) => void
  setStatus: (status: TimerStatus) => void
  setTick: (remaining: number) => void
  setDuration: (seconds: number) => void
  setActiveTask: (task: GoogleTask | null) => void
  incrementFocusSessions: () => void
  resetCycle: () => void
}

export const useTimerStore = create<TimerState>((set) => ({
  phase: 'focus',
  status: 'idle',
  remaining: 25 * 60,
  totalDuration: 25 * 60,
  completedFocusSessions: 0,
  activeTask: null,

  setPhase: (phase) => set({ phase }),
  setStatus: (status) => set({ status }),
  setTick: (remaining) => set({ remaining }),
  setDuration: (seconds) => set({ remaining: seconds, totalDuration: seconds }),
  setActiveTask: (activeTask) => set({ activeTask }),
  incrementFocusSessions: () =>
    set((state) => ({ completedFocusSessions: state.completedFocusSessions + 1 })),
  resetCycle: () => set({ completedFocusSessions: 0 }),
}))
