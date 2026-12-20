import path from 'node:path';
import pino from 'pino';

export type Logger = pino.Logger;

/**
 * Adds `caller` (file:line of the log call) to every line. It is configuration only:
 * call sites use the pino instance directly.
 */
function caller(): { caller?: string } {
  const frames = (new Error().stack ?? '').split('\n').slice(1);
  const frame = frames.find(
    (line) =>
      !line.includes('node_modules') &&
      !line.includes('node:') &&
      !/logger\/logger\.[jt]s/.test(line),
  );
  const location = frame?.match(/\(?([^()\s]+:\d+):\d+\)?$/)?.[1];
  return location ? { caller: path.relative(process.cwd(), location) } : {};
}

export function newLogger(level: string, destination?: pino.DestinationStream): Logger {
  return pino(
    {
      level,
      base: { pid: process.pid },
      timestamp: pino.stdTimeFunctions.isoTime,
      mixin: caller,
      redact: ['*.password', '*.token', '*.apiKey', '*.authorization', '*.refreshToken'],
    },
    destination ?? pino.destination(1),
  );
}
