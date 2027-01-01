import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { isVersionRequest, type VersionResponse } from './sw-protocol'

declare let self: ServiceWorkerGlobalScope
declare const __APP_VERSION__: string

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

// No skipWaiting(): a new version waits until the user agrees to the update (NFR-09).
self.addEventListener('message', (event) => {
  if (!isVersionRequest(event.data)) {
    return
  }
  const response: VersionResponse = { version: __APP_VERSION__ }
  event.ports[0]?.postMessage(response)
})
