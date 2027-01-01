import { onBeforeUnmount, onMounted, watch } from 'vue'
import log from 'loglevel'

export type WakeLockProvider = Pick<WakeLock, 'request'>

export interface WakeLockController {
  // Requests or releases the lock, so that it matches the wanted state.
  sync(): Promise<void>
}

export function createWakeLockController(
  provider: WakeLockProvider | undefined,
  isWanted: () => boolean,
): WakeLockController {
  let sentinel: WakeLockSentinel | undefined
  let requesting = false

  async function sync(): Promise<void> {
    if (!provider || requesting) {
      return
    }
    try {
      if (!isWanted()) {
        const held = sentinel
        sentinel = undefined
        await held?.release()
        return
      }
      if (sentinel && !sentinel.released) {
        return
      }
      requesting = true
      sentinel = await provider.request('screen')
    } catch (error) {
      // For example a low battery. The page works without the lock (FR-18).
      log.debug('Screen wake lock failed', error)
      return
    } finally {
      requesting = false
    }
    if (!isWanted()) {
      await sync()
    }
  }

  return { sync }
}

// Keeps the screen on while the component is visible and active returns true (FR-18).
export function useWakeLock(active: () => boolean): void {
  let mounted = false
  const provider = (navigator as Partial<Navigator>).wakeLock
  const controller = createWakeLockController(
    provider,
    () => mounted && active() && document.visibilityState === 'visible',
  )

  function update(): void {
    void controller.sync()
  }

  watch(active, update)
  onMounted(() => {
    mounted = true
    // The browser releases the lock when the page is hidden, so it is requested again on return.
    document.addEventListener('visibilitychange', update)
    update()
  })
  onBeforeUnmount(() => {
    mounted = false
    document.removeEventListener('visibilitychange', update)
    update()
  })
}
