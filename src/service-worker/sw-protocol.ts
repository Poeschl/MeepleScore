export const GET_VERSION = 'GET_VERSION'

export interface VersionRequest {
  type: typeof GET_VERSION
}

export interface VersionResponse {
  version: string
}

export function isVersionRequest(data: unknown): data is VersionRequest {
  return typeof data === 'object' && data !== null && 'type' in data && data.type === GET_VERSION
}
