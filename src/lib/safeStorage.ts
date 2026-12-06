/* localStorage can throw (private mode, sandboxed iframes, blocked cookies).
   Every read/write in the app goes through here so a storage failure can
   never blank the page. */

const memory = new Map<string, string>();

function storage(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = "__probe__";
    s.setItem(probe, "1");
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function readLocal(key: string): string | null {
  try {
    const s = storage();
    if (s) return s.getItem(key);
  } catch {
    /* ignore */
  }
  return memory.get(key) ?? null;
}

export function writeLocal(key: string, value: string): void {
  memory.set(key, value);
  try {
    storage()?.setItem(key, value);
  } catch {
    /* ignore */
  }
}
