import { useAppStore } from '../store/useAppStore'
import { useGoogleTasks } from '../hooks/useGoogleTasks'
import { ipcInvoke } from '../hooks/useIpc'
import styles from './Toolbar.module.css'

export default function Toolbar() {
  const { authStatus, userProfile, isSyncingTasks, setIsSettingsOpen } = useAppStore()
  const { syncAll: syncTasks } = useGoogleTasks()

  async function handleLogin() {
    useAppStore.getState().setAuthStatus('authenticating')
    await ipcInvoke('auth:login')
  }

  async function handleLogout() {
    await ipcInvoke('auth:logout')
  }

  return (
    <div className={styles.toolbar}>
      <div className={styles.authInfo}>
        {authStatus === 'authenticated' && userProfile ? (
          <>
            {userProfile.photoUrl ? (
              <img src={userProfile.photoUrl} alt="" className={styles.avatar} />
            ) : (
              <div className={styles.avatarPlaceholder}>
                {userProfile.email[0].toUpperCase()}
              </div>
            )}
            <span className={styles.email}>{userProfile.email}</span>
          </>
        ) : null}
      </div>

      {authStatus === 'authenticated' ? (
        <>
          <button
            className={styles.iconBtn}
            onClick={syncTasks}
            disabled={isSyncingTasks}
            title="Sync tasks"
          >
            <SyncIcon className={isSyncingTasks ? styles.spinning : undefined} />
          </button>
          <button
            className={styles.iconBtn}
            onClick={() => setIsSettingsOpen(true)}
            title="Settings"
          >
            <GearIcon />
          </button>
          <button className={styles.iconBtn} onClick={handleLogout} title="Sign out">
            <SignOutIcon />
          </button>
        </>
      ) : authStatus === 'authenticating' ? (
        <span className={styles.email}>Connecting…</span>
      ) : (
        <>
          <button className={styles.iconBtn} onClick={() => setIsSettingsOpen(true)} title="Settings">
            <GearIcon />
          </button>
          <button className={styles.loginBtn} onClick={handleLogin}>
            Connect Google Tasks
          </button>
        </>
      )}
    </div>
  )
}

function SyncIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.5 2.5A6.5 6.5 0 0 0 2 7.5" />
      <path d="M2.5 13.5A6.5 6.5 0 0 0 14 8.5" />
      <polyline points="2.5,2.5 2.5,6.5 6.5,6.5" />
      <polyline points="13.5,13.5 13.5,9.5 9.5,9.5" />
    </svg>
  )
}

function GearIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="2.5" />
      <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M2.7 2.7l1.06 1.06M12.24 12.24l1.06 1.06M2.7 13.3l1.06-1.06M12.24 3.76l1.06-1.06" />
    </svg>
  )
}

function SignOutIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h3" />
      <polyline points="10,4 14,8 10,12" />
      <line x1="14" y1="8" x2="6" y2="8" />
    </svg>
  )
}
