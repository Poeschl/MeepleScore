export const GET_VERSION = 'GET_VERSION'
// Name is fixed by workbox-window, which sends this message.
const SKIP_WAITING = 'SKIP_WAITING'

export interface VersionRequest {
  type: typeof GET_VERSION
}

export interface VersionResponse {
  version: string
}

function hasType(data: unknown, type: string): boolean {
  return typeof data === 'object' && data !== null && 'type' in data && data.type === type
}

export function isVersionRequest(data: unknown): data is VersionRequest {
  return hasType(data, GET_VERSION)
}

export function isSkipWaitingRequest(data: unknown): boolean {
  return hasType(data, SKIP_WAITING)
}
