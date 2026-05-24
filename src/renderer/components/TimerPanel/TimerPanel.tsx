import { useDroppable } from '@dnd-kit/core'
import { useTimer } from '../../hooks/useTimer'
import { useTimerStore } from '../../store/useTimerStore'
import { Phase } from '../../store/types'
import styles from './TimerPanel.module.css'

const CLOCK_SIZE = 268
const STROKE = 12
const R = (CLOCK_SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * R

const PHASE_LABELS: Record<Phase, string> = {
  focus: 'Focus',
  shortBreak: 'Short Break',
  longBreak: 'Long Break',
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function TimerPanel() {
  const { phase, status, remaining, progress, activeTask, start, pause, reset, skip, switchPhase } = useTimer()
  const { completedFocusSessions } = useTimerStore()

  const { setNodeRef, isOver } = useDroppable({ id: 'clock-drop-zone' })

  const isBreak = phase !== 'focus'
  const accentColor = isBreak ? 'var(--color-accent-break)' : 'var(--color-accent-focus)'
  const dashOffset = CIRCUMFERENCE * (1 - progress)

  const showDropHint = isOver

  return (
    <div className={styles.panel}>
      {/* Active task name */}
      <div className={`${styles.activeTask} ${!activeTask ? styles.empty : ''}`}>
        {activeTask?.title ?? ''}
      </div>

      {/* Clock drop zone */}
      <div
        ref={setNodeRef}
        className={[
          styles.clockZone,
          isOver ? styles.clockZoneDroppable : '',
          status === 'running' && !isBreak ? styles.clockZoneRunning : '',
          status === 'running' && isBreak ? styles.clockZoneRunningBreak : '',
        ].filter(Boolean).join(' ')}
        style={{ width: CLOCK_SIZE, height: CLOCK_SIZE }}
      >
        <div className={`${styles.dropHint} ${showDropHint ? styles.dropHintActive : ''}`} />
        <div className={`${styles.dropOverlay} ${showDropHint ? styles.dropOverlayActive : ''}`} />

        {/* SVG ring */}
        <svg
          className={styles.clockSvg}
          width={CLOCK_SIZE}
          height={CLOCK_SIZE}
          viewBox={`0 0 ${CLOCK_SIZE} ${CLOCK_SIZE}`}
        >
          {/* Solid face so drop-shadow applies to the full circle area */}
          <circle
            className={styles.clockFace}
            cx={CLOCK_SIZE / 2}
            cy={CLOCK_SIZE / 2}
            r={R - STROKE / 2}
          />
          <circle
            className={styles.clockTrack}
            cx={CLOCK_SIZE / 2}
            cy={CLOCK_SIZE / 2}
            r={R}
            strokeWidth={STROKE}
          />
          <circle
            className={styles.clockProgress}
            cx={CLOCK_SIZE / 2}
            cy={CLOCK_SIZE / 2}
            r={R}
            strokeWidth={STROKE}
            stroke={accentColor}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
          />
        </svg>

        {/* Center content */}
        <div className={styles.clockCenter}>
          <div className={styles.timeDisplay}>{formatTime(remaining)}</div>
          <div className={styles.phaseLabel}>{PHASE_LABELS[phase]}</div>
          {!activeTask && status === 'idle' && (
            <div className={`${styles.dropLabel} ${styles.dropLabelVisible}`}>
              Drop a task here
            </div>
          )}
        </div>
      </div>

      {/* Phase tabs */}
      <div className={styles.phaseTabs}>
        {(['focus', 'shortBreak', 'longBreak'] as Phase[]).map((p) => (
          <button
            key={p}
            className={`${styles.phaseTab} ${phase === p ? styles.phaseTabActive : ''}`}
            onClick={() => switchPhase(p)}
          >
            {PHASE_LABELS[p]}
          </button>
        ))}
      </div>

      {/* Session controls */}
      <div className={styles.controls}>
        {status === 'running' ? (
          <button className={`${styles.primaryBtn} ${isBreak ? styles.primaryBtnBreak : ''}`} onClick={pause}>
            Pause
          </button>
        ) : (
          <button className={`${styles.primaryBtn} ${isBreak ? styles.primaryBtnBreak : ''}`} onClick={start}>
            {status === 'paused' ? 'Resume' : 'Start'}
          </button>
        )}
        <button className={styles.secondaryBtn} onClick={skip}>Skip</button>
        <button className={styles.secondaryBtn} onClick={reset}>Reset</button>
      </div>

      {/* Cycle dots: 4 pomodoros per cycle */}
      <div className={styles.cycleDots}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className={`${styles.dot} ${i < (completedFocusSessions % 4) ? styles.dotFilled : ''}`}
          />
        ))}
      </div>
    </div>
  )
}
