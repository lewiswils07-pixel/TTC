// The iPhone app shares the web app's data code (../app/src/lib), rules.json and brand.json,
// so a rule or a database call is written once. Two web-only files are swapped for iPhone versions.
const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const projectRoot = __dirname
const webApp = path.resolve(projectRoot, '../app')
const webLib = path.join(webApp, 'src', 'lib')

/** Web files in ../app/src/lib that the iPhone app replaces with its own (in src/platform). */
const SWAPS = new Map(['supabase.ts', 'visible.ts'].map((file) => [path.join(webLib, file), path.join(projectRoot, 'src', 'platform', file)]))

const config = getDefaultConfig(projectRoot)
config.watchFolders = [webApp]
const skip = (dir) => new RegExp(`^${path.join(webApp, dir).replace(/[/\\.]/g, '\\$&')}([/\\\\].*)?$`)
config.resolver.blockList = [].concat(config.resolver.blockList ?? [], ['node_modules', 'dist', 'ios', 'e2e', 'tests', 'public'].map(skip))

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Packages used by the shared files come from this app's node_modules.
  const fromWeb = context.originModulePath.startsWith(webApp + path.sep)
  const origin = fromWeb && !moduleName.startsWith('.') ? { ...context, originModulePath: path.join(projectRoot, 'package.json') } : context
  const resolved = context.resolveRequest(origin, moduleName, platform)
  const swap = resolved.type === 'sourceFile' && SWAPS.get(resolved.filePath)
  return swap ? { type: 'sourceFile', filePath: swap } : resolved
}

module.exports = config
