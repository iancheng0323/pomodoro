import { createPortal } from 'react-dom'
import { useAppStore } from '../../store/useAppStore'
import { useTimerStore } from '../../store/useTimerStore'
import { ipcInvoke } from '../../hooks/useIpc'
import { Settings } from '../../store/types'
import styles from './SettingsModal.module.css'

export default function SettingsModal() {
  const { settings, updateSettings, setIsSettingsOpen } = useAppStore()
  const { phase, setDuration } = useTimerStore()

  function handleChange(key: keyof Settings, value: number | boolean) {
    const patch = { [key]: value } as Partial<Settings>
    updateSettings(patch)
    ipcInvoke('settings:update', patch).catch(() => {})

    // Update timer duration live if in relevant phase
    if (key === 'focusDuration' && phase === 'focus') {
      setDuration((value as number) * 60)
    } else if (key === 'shortBreakDuration' && phase === 'shortBreak') {
      setDuration((value as number) * 60)
    } else if (key === 'longBreakDuration' && phase === 'longBreak') {
      setDuration((value as number) * 60)
    }
  }

  const modal = (
    <div className={styles.overlay} onClick={(e) => { if (e.target === e.currentTarget) setIsSettingsOpen(false) }}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <span className={styles.title}>Settings</span>
          <button className={styles.closeBtn} onClick={() => setIsSettingsOpen(false)}>
            <CloseIcon />
          </button>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionTitle}>Session Durations</div>

          <DurationField
            label="Focus"
            value={settings.focusDuration}
            min={1} max={60}
            onChange={(v) => handleChange('focusDuration', v)}
          />
          <DurationField
            label="Short Break"
            value={settings.shortBreakDuration}
            min={1} max={30}
            onChange={(v) => handleChange('shortBreakDuration', v)}
          />
          <DurationField
            label="Long Break"
            value={settings.longBreakDuration}
            min={5} max={60}
            onChange={(v) => handleChange('longBreakDuration', v)}
          />
        </div>

        <div className={styles.divider} />

        <div className={styles.section}>
          <div className={styles.sectionTitle}>Auto-start</div>

          <div className={styles.field}>
            <span className={styles.fieldLabel}>Auto-start breaks</span>
            <div className={styles.toggle}>
              <input
                type="checkbox"
                className={styles.toggleInput}
                checked={settings.autoStartBreaks}
                onChange={(e) => handleChange('autoStartBreaks', e.target.checked)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <span className={styles.fieldLabel}>Auto-start pomodoros</span>
            <div className={styles.toggle}>
              <input
                type="checkbox"
                className={styles.toggleInput}
                checked={settings.autoStartPomodoros}
                onChange={(e) => handleChange('autoStartPomodoros', e.target.checked)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  return createPortal(modal, document.body)
}

function DurationField({
  label, value, min, max, onChange
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (v: number) => void
}) {
  return (
    <div className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <div className={styles.sliderGroup}>
        <input
          type="range"
          className={styles.slider}
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <span className={styles.sliderValue}>{value}m</span>
      </div>
    </div>
  )
}

function CloseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <line x1="1" y1="1" x2="11" y2="11" />
      <line x1="11" y1="1" x2="1" y2="11" />
    </svg>
  )
}
