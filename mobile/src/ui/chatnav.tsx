// "Chats" with Connections, Groups and Requests along the top, as on the web app (../app/src/components/SubNav.tsx).
// Each is its own screen, swapped in place (no slide), so links to /groups or /requests still land on the right one.
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { CHAT_NAV } from '@lib/nav'
import { cachedTabCounts, loadTabCounts } from '@lib/tabCounts'
import { PageTitle, SubNav } from './kit'

type Key = 'connections' | 'groups' | 'requests'
const KEYS: Key[] = ['connections', 'groups', 'requests']
const PATHS = { connections: '/chats', groups: '/chats/groups', requests: '/chats/requests' } as const

/** Pass `requests` when the screen already knows how many are waiting. */
export function ChatNav({ current, requests }: { current: Key; requests?: number }) {
  const [waiting, setWaiting] = useState(() => cachedTabCounts()?.requests ?? 0)
  useEffect(() => {
    let live = true
    loadTabCounts().then(
      (c) => live && setWaiting(c.requests ?? 0),
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [])
  const n = requests ?? waiting
  return (
    <>
      <PageTitle>Chats</PageTitle>
      <SubNav
        items={CHAT_NAV.map((item, i) => ({ key: KEYS[i], label: item.label, count: KEYS[i] === 'requests' ? n : undefined }))}
        current={current}
        onPick={(key) => {
          // Connections is the first screen, always underneath: go back to it rather than adding another.
          if (key === 'connections') router.dismissTo(PATHS.connections)
          else if (current === 'connections') router.push(PATHS[key])
          else router.replace(PATHS[key])
        }}
      />
    </>
  )
}
