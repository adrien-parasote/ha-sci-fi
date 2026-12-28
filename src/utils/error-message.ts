import {msg} from '@lit/localize';

/**
 * The text of a failure, readable on screen. Home Assistant rejects a call with a plain
 * `{ code, message }` object, and its connection with a bare number.
 */
export function errorMessage(err: unknown): string {
  const text: unknown =
    typeof err === 'object' && err !== null
      ? (err as {message?: unknown}).message
      : err;
  return typeof text === 'string' && text.trim() !== ''
    ? text
    : msg('Action failed');
}
