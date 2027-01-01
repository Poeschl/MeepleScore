import { expect, it, vi } from 'vitest'
import log from 'loglevel'
import { setupLogging } from '../config/logging'

it('writes debug messages with timestamp and level', () => {
  // given
  const write = vi.fn()
  vi.spyOn(console, 'log').mockImplementation(write)
  vi.spyOn(console, 'debug').mockImplementation(write)
  setupLogging()

  // when
  log.debug('probe')

  // then
  expect(write).toHaveBeenCalledOnce()
  expect(write.mock.calls[0]?.join(' ')).toMatch(/\[\d{4}-\d{2}-\d{2}T.*Z\].*DEBUG.*probe/)
})
