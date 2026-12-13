// The shared web code keeps small choices (like "Not now") in the browser's localStorage. The phone has no
// localStorage, so this provides one: it reads everything once at start-up, answers straight away from memory,
// and saves each change to the phone in the background. sessionStorage lasts until the app is closed.
import AsyncStorage from '@react-native-async-storage/async-storage'

const PREFIX = 'sodalis.'

type Store = Record<string, string>

/** A storage object whose own keys are only the saved items (so Object.keys(localStorage) works as in a
 *  browser). `save` keeps changes on the phone; without it they last until the app is closed. */
function memoryStorage(save: boolean): Store {
  const store: Store = {}
  const method = (value: unknown) => ({ value, enumerable: false })
  Object.defineProperties(store, {
    getItem: method((key: string) => (Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null)),
    setItem: method((key: string, value: string) => {
      store[key] = String(value)
      if (save) void AsyncStorage.setItem(PREFIX + key, String(value))
    }),
    removeItem: method((key: string) => {
      delete store[key]
      if (save) void AsyncStorage.removeItem(PREFIX + key)
    }),
  })
  return store
}

/** Loads saved choices into memory. Call once before the first screen draws. */
export async function installStorage(): Promise<void> {
  // Already there when the app is opened in a web browser for testing.
  if ('localStorage' in globalThis) return
  const local = memoryStorage(true)
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX))
  for (const [key, value] of await AsyncStorage.multiGet(keys)) {
    if (value !== null) local[key.slice(PREFIX.length)] = value
  }
  Object.assign(globalThis, { localStorage: local, sessionStorage: memoryStorage(false) })
}
