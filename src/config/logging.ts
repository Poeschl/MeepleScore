import type { ChalkInstance } from 'chalk'
import chalk from 'chalk'
import log from 'loglevel'
import prefix from 'loglevel-plugin-prefix'

const DEFAULT_LOG_LEVEL = 'debug'

const LEVEL_COLORS: Record<string, ChalkInstance> = {
  TRACE: chalk.magenta,
  DEBUG: chalk.cyan,
  INFO: chalk.blue,
  WARN: chalk.yellow,
  ERROR: chalk.red,
}

export function setupLogging(): void {
  log.setLevel(DEFAULT_LOG_LEVEL)

  prefix.reg(log)
  prefix.apply(log, {
    format(level, _name, timestamp) {
      // Typed as Date, but it is the string returned by timestampFormatter.
      return `${chalk.gray(`[${String(timestamp)}]`)} ${LEVEL_COLORS[level](level)}`
    },
    levelFormatter(level) {
      return level.toUpperCase()
    },
    timestampFormatter(date) {
      return date.toISOString()
    },
  })
}
