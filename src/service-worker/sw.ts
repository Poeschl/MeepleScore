import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { isSkipWaitingRequest, isVersionRequest, type VersionResponse } from './sw-protocol'

declare let self: ServiceWorkerGlobalScope
// Replaced by the build; undefined in `npm run dev`, where the build transform does not run.
declare const __APP_VERSION__: string | undefined

const version = typeof __APP_VERSION__ === 'undefined' ? 'dev' : __APP_VERSION__

// Development only: replace an old worker at once, so a stale or broken one does not stay active.
// In a build, a new version waits until the user agrees to the update (NFR-09).
if (typeof __APP_VERSION__ === 'undefined') {
  void self.skipWaiting()
  self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim())
  })
}

cleanupOutdatedCaches()
// The list is empty in `npm run dev`. Then no precache or navigation route is registered,
// because Workbox would log "did not find a match" for every request.
const precacheEntries = self.__WB_MANIFEST
if (precacheEntries.length > 0) {
  precacheAndRoute(precacheEntries)
  registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))
}

self.addEventListener('message', (event) => {
  // Sent only after the user agreed to the update.
  if (isSkipWaitingRequest(event.data)) {
    void self.skipWaiting()
    return
  }
  if (!isVersionRequest(event.data)) {
    return
  }
  const response: VersionResponse = { version }
  event.ports[0]?.postMessage(response)
})
