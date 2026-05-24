import { BrowserWindow } from 'electron'

export class PomodoroTimer {
  private endTime: number | null = null
  private intervalId: NodeJS.Timeout | null = null
  private win: BrowserWindow
  private onComplete: () => void

  constructor(win: BrowserWindow, onComplete: () => void) {
    this.win = win
    this.onComplete = onComplete
  }

  start(durationSeconds: number) {
    this.stop()
    this.endTime = Date.now() + durationSeconds * 1000
    this.win.webContents.send('timer:started')
    this.tick()
    this.intervalId = setInterval(() => this.tick(), 500)
  }

  pause() {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
    this.win.webContents.send('timer:paused')
  }

  reset() {
    this.stop()
    this.win.webContents.send('timer:reset')
  }

  private stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
    this.endTime = null
  }

  private tick() {
    if (this.endTime === null) return
    const remaining = Math.max(0, Math.ceil((this.endTime - Date.now()) / 1000))
    this.win.webContents.send('timer:tick', remaining)
    if (remaining === 0) {
      this.stop()
      this.win.webContents.send('timer:complete')
      this.onComplete()
    }
  }
}
