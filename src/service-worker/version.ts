import { GET_VERSION, type VersionResponse } from './sw-protocol'

export function requestServiceWorkerVersion(): Promise<string> {
  return navigator.serviceWorker.ready.then(
    (registration) =>
      new Promise<string>((resolve, reject) => {
        const worker = registration.active
        if (!worker) {
          reject(new Error('No active service worker'))
          return
        }
        const channel = new MessageChannel()
        channel.port1.onmessage = (event: MessageEvent<VersionResponse>) => {
          resolve(event.data.version)
        }
        worker.postMessage({ type: GET_VERSION }, [channel.port2])
      }),
  )
}
