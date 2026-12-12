// Copies the app name from brand.json into the iPhone project,
// which keep their own copy. Run by `npm run cap:sync`.
import { readFileSync, writeFileSync } from 'node:fs'

const brand = JSON.parse(readFileSync(new URL('../brand.json', import.meta.url), 'utf8'))
const xmlEscape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, "\\'")

function edit(path, pattern, replacement) {
  const url = new URL(`../${path}`, import.meta.url)
  const before = readFileSync(url, 'utf8')
  const after = before.replace(pattern, replacement)
  if (after !== before) {
    writeFileSync(url, after)
    console.log(`Updated ${path}`)
  }
}

// The short name fits under the icon on the home screen; the App Store listing keeps the full name.
const name = xmlEscape(brand.shortName)
edit('ios/App/App/Info.plist', /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/, `$1${name}$2`)
