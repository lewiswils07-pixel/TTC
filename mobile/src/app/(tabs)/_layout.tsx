// The three tabs, as a real iPhone tab bar: Trips, Chats and Me (the same three as the web app).
import { Redirect } from 'expo-router'
import { NativeTabs } from 'expo-router/native-tabs'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { useSession } from '@lib/session-context'
import { loadTabCounts, refreshTabCounts, type Counts } from '@lib/tabCounts'
import { useMyProfile } from '@lib/useMyProfile'
import { colors, fonts } from '../../theme'
import { TabBarContext } from '../../ui/tabbar'

const badge = (n: number) => (n > 9 ? '9+' : String(n))

export default function TabsLayout() {
  const { session } = useSession()
  const { data } = useMyProfile(session!.user.id)
  const [counts, setCounts] = useState<Counts>({})
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    const load = () => void loadTabCounts().then(setCounts, () => undefined)
    load()
    const every = setInterval(() => {
      refreshTabCounts()
      load()
    }, 30_000)
    const sub = AppState.addEventListener('change', (state) => state === 'active' && load())
    return () => {
      clearInterval(every)
      sub.remove()
    }
  }, [])

  // Members who haven't finished setting up their profile do that first.
  if (data && !data.profile.onboarded_at) return <Redirect href="/onboarding" />
  const chats = (counts.chat ?? 0) + (counts.requests ?? 0)

  return (
    <TabBarContext.Provider value={setHidden}>
      {/* iOS 26 draws the bar as Liquid Glass itself; older iPhones get frosted glass to match. */}
      <NativeTabs tintColor={colors.accent} labelStyle={{ fontFamily: fonts.medium }} hidden={hidden} blurEffect="systemChromeMaterialLight">
        <NativeTabs.Trigger name="trips">
          <NativeTabs.Trigger.Icon sf="airplane" />
          <NativeTabs.Trigger.Label>Trips</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="chats">
          <NativeTabs.Trigger.Icon sf={{ default: 'bubble.left.and.bubble.right', selected: 'bubble.left.and.bubble.right.fill' }} />
          <NativeTabs.Trigger.Label>Chats</NativeTabs.Trigger.Label>
          {/* Only when something is waiting: a "0" badge still showed with hidden (Lewis, 30 Dec). */}
          {chats > 0 && <NativeTabs.Trigger.Badge>{badge(chats)}</NativeTabs.Trigger.Badge>}
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="me">
          <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} />
          <NativeTabs.Trigger.Label>Me</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </TabBarContext.Provider>
  )
}
