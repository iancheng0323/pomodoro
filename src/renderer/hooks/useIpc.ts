import { useEffect } from 'react'

// Typed wrapper around window.electronAPI exposed by the preload contextBridge.
// Returns a cleanup function so callers can use it directly in useEffect.

export function useIpcOn<T>(
  channel: string,
  handler: (data: T) => void
): void {
  useEffect(() => {
    const api = (window as any).electronAPI
    if (!api) return
    return api.on(channel, handler)
  }, [channel, handler])
}

export function ipcSend(channel: string, ...args: unknown[]): void {
  const api = (window as any).electronAPI
  if (api) api.send(channel, ...args)
}

export async function ipcInvoke<T>(channel: string, ...args: unknown[]): Promise<T> {
  const api = (window as any).electronAPI
  if (!api) throw new Error('electronAPI not available')
  return api.invoke(channel, ...args)
}
