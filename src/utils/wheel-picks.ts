/**
 * wheel-picks.ts — what a person picked on a wheel, from the pick until Home
 * Assistant has answered it. Each wheel has a pick and a timer of its own: only
 * the last pick is sent, once the wheel has been quiet for the delay.
 */

/** A pick not yet released to Home Assistant's state; `sent` once its value left. */
export interface WheelPick {
  /** Position in the list the wheel offers. */
  readonly index: number;
  readonly sent: boolean;
}

/** The pick of each wheel that has one. */
export type PendingPicks<K> = ReadonlyMap<K, WheelPick>;

/** What the owner of the wheels provides. `K` names a wheel. */
export interface WheelPicksOptions<K> {
  readonly delayMs: number;
  /** How many items the wheel offers now; 0 while it takes no pick. */
  readonly offered: (wheel: K) => number;
  readonly send: (wheel: K, index: number) => void;
  /** Receives a new map at every change: a card keeps it in a reactive property and draws from it. */
  readonly publish: (picks: PendingPicks<K>) => void;
}

export class WheelPicks<K> {
  private _picks: PendingPicks<K> = new Map();
  private readonly _timers = new Map<K, ReturnType<typeof setTimeout>>();

  constructor(private readonly _options: WheelPicksOptions<K>) {}

  /** Remembers the pick and restarts the delay of this wheel; an item the wheel does not offer is ignored. */
  pick(wheel: K, index: number): void {
    if (!Number.isInteger(index) || index < 0 || !this._offers(wheel, index))
      return;
    this._set(wheel, {index, sent: false});
    this._cancelTimer(wheel);
    this._timers.set(
      wheel,
      setTimeout(() => this._send(wheel), this._options.delayMs)
    );
  }

  /** To call when new states arrive: they replace a pick already sent, and drop one that is no longer offered. */
  release(): void {
    for (const [wheel, pick] of this._picks) {
      if (!pick.sent && this._offers(wheel, pick.index)) continue;
      this._cancelTimer(wheel);
      this._set(wheel, undefined);
    }
  }

  /** Forgets every pick; what was waiting is never sent. */
  clear(): void {
    for (const timer of this._timers.values()) clearTimeout(timer);
    this._timers.clear();
    this._replace(new Map());
  }

  private _send(wheel: K): void {
    this._timers.delete(wheel);
    const index = this._picks.get(wheel)?.index;
    if (index === undefined) return;
    if (!this._offers(wheel, index)) {
      this._set(wheel, undefined);
      return;
    }
    this._set(wheel, {index, sent: true});
    this._options.send(wheel, index);
  }

  private _offers(wheel: K, index: number): boolean {
    return index < this._options.offered(wheel);
  }

  private _cancelTimer(wheel: K): void {
    clearTimeout(this._timers.get(wheel));
    this._timers.delete(wheel);
  }

  private _set(wheel: K, pick: WheelPick | undefined): void {
    const picks = new Map(this._picks);
    if (pick) picks.set(wheel, pick);
    else picks.delete(wheel);
    this._replace(picks);
  }

  private _replace(picks: PendingPicks<K>): void {
    this._picks = picks;
    this._options.publish(picks);
  }
}
