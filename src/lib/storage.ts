type Area = 'localStorage' | 'sessionStorage';

/** Web storage can be missing, full or blocked: the game must still work without it. */
export function readStorage(key: string, area: Area = 'localStorage'): unknown {
  try {
    const value = window[area].getItem(key);
    return value === null ? null : JSON.parse(value);
  } catch {
    return null;
  }
}

/** Returns whether the value was stored. Otherwise it is only kept until the page closes. */
export function writeStorage(key: string, value: unknown, area: Area = 'localStorage'): boolean {
  try {
    if (value === null) window[area].removeItem(key);
    else window[area].setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
