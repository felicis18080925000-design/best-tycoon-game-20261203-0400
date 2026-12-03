// Saving: the run is stored in localStorage every morning, so Continue picks up at the next night.

const KEY = 'lantern-lane-save-v1';

export function saveRun(state) {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode or a full disk: the game still plays, it just will not remember.
  }
}

export function loadRun() {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    return state && state.version === 1 ? state : null;
  } catch {
    return null;
  }
}

export function clearRun() {
  try {
    globalThis.localStorage?.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
