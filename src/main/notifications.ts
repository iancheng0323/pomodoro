import { Notification } from 'electron'
import { Phase } from '../shared/types'

const MESSAGES: Record<Phase, { title: string; body: string }> = {
  focus: { title: 'Focus session complete', body: "Time for a break — great work!" },
  shortBreak: { title: 'Break over', body: 'Ready to get back to it?' },
  longBreak: { title: 'Long break over', body: 'Feeling refreshed? Start your next session.' },
}

export function notifyPhaseComplete(completedPhase: Phase) {
  if (!Notification.isSupported()) return
  const { title, body } = MESSAGES[completedPhase]
  new Notification({ title, body }).show()
}
