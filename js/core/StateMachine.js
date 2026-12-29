/**
 * StateMachine — Tracks active game state and notifies listeners on transition.
 */
export class StateMachine {
  /**
   * @param {string} initialState
   */
  constructor(initialState) {
    this._state = initialState;
    this._listeners = new Set();
  }

  get current() {
    return this._state;
  }

  is(state) {
    return this._state === state;
  }

  transition(nextState) {
    if (nextState === this._state) return false;
    const previous = this._state;
    this._state = nextState;
    for (const listener of this._listeners) {
      listener(nextState, previous);
    }
    return true;
  }

  onChange(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }
}
