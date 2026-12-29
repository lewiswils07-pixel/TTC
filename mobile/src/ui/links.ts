// The shared code links to web addresses (like "/connections" or "/onboarding?step=2"). These turn them into the
// iPhone app's own screens, so a link written once works in both apps.
import { router, type Href } from 'expo-router'
import { openWeb } from './web'

/** The legal pages open from the web app in a Safari sheet, so there's one copy of the wording to keep up to date. */
const WEB_ONLY = /^\/(terms|privacy|community-rules|company)\b/

const MAP: [RegExp, string][] = [
  [/^\/connections\/same-time/, '/trips/same-time'],
  [/^\/connections\/people\/([^/?#]+)/, '/member/$1'],
  [/^\/connections\b.*/, '/trips'],
  [/^\/requests#blocked/, '/me/blocked'],
  [/^\/requests\b.*/, '/chats/requests'],
  [/^\/messages\/([^/?#]+)\/(plan|share)/, '/chats/$1/$2'],
  [/^\/messages\/([^/?#]+)/, '/chats/$1'],
  [/^\/messages\b.*/, '/chats'],
  [/^\/plan-together\/([^/?#]+)/, '/chats/plan-together/$1'],
  [/^\/trips\/?$/, '/trips/mine'],
  [/^\/groups\/new/, '/chats/groups/new'],
  [/^\/groups\/([^/?#]+)/, '/chats/groups/$1'],
  [/^\/groups\b.*/, '/chats/groups'],
  [/^\/profile\/preview/, '/me/preview'],
  [/^\/profile\?tab=plus.*/, '/me/plus'],
  [/^\/profile\?tab=safety.*/, '/me/safety'],
  [/^\/profile\b.*/, '/me'],
  [/^\/settings\/privacy/, '/me/privacy'],
  [/^\/settings\b.*/, '/me/settings'],
  [/^\/account\b.*/, '/me/account'],
  [/^\/meeting-safely#.*/, '/meeting-safely'],
  [/^\/verify-id\b.*/, '/me/verify'],
]

/** The iPhone screen for a web app address. Addresses that are the same in both apps pass straight through. */
export function href(webPath: string): Href {
  for (const [from, to] of MAP) if (from.test(webPath)) return webPath.replace(from, to) as Href
  return webPath as Href
}

/** Opens the screen for a web app address. */
export function go(webPath: string): void {
  if (WEB_ONLY.test(webPath)) openWeb(webPath)
  else router.push(href(webPath))
}
