// The iPhone's JavaScript engine (Hermes) has no Intl.DisplayNames, which the shared code uses for country names
// ("Lisbon, Portugal"). This adds a small stand-in with the English names, before anything else loads.
import names from './countries.json'

const NAMES = names as Record<string, string>

if (typeof Intl.DisplayNames !== 'function') {
  class DisplayNames {
    of(code: string): string | undefined {
      return NAMES[code.toUpperCase()] ?? code
    }
  }
  Object.defineProperty(Intl, 'DisplayNames', { value: DisplayNames, configurable: true, writable: true })
}
