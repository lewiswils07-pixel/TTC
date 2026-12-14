// The whole app: fonts, saved choices and the sign-in, then either the sign-in screens or the three tabs.
import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold } from '@expo-google-fonts/figtree'
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useState } from 'react'
import { needsPasswordChoice } from '@lib/auth'
import { installGeolocation } from '../platform/geolocation'
import { installStorage } from '../platform/storage'
import { SessionProvider } from '../session'
import { colors, fonts } from '../theme'

/** Pages opened over the tabs, with a Back button. */
const page = { headerShown: true, headerStyle: { backgroundColor: colors.paper }, headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' } as const

// Keep the launch screen (logo on cream) up until the first screen is ready.
void SplashScreen.preventAutoHideAsync()
installGeolocation()

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, Newsreader_500Medium })
  const [stored, setStored] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    installStorage().finally(() => setStored(true))
  }, [])
  const ready = fontsLoaded && stored && signedIn
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync()
  }, [ready])
  const onReady = useCallback(() => setSignedIn(true), [])
  if (!fontsLoaded || !stored) return null

  return (
    <SessionProvider onReady={onReady}>
      {({ session, holding }) => {
        const inside = !!session && !holding && !needsPasswordChoice(session.user)
        return (
          <>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.paper },
                headerTintColor: colors.accent,
                headerTitleStyle: { fontFamily: fonts.semibold, color: colors.ink },
              }}
            >
              <Stack.Protected guard={!inside}>
                <Stack.Screen name="(auth)" />
              </Stack.Protected>
              <Stack.Protected guard={inside}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
                <Stack.Screen name="welcome" options={{ gestureEnabled: false, animation: 'fade' }} />
                <Stack.Screen name="report" options={{ presentation: 'formSheet', headerShown: true, title: 'Report', sheetAllowedDetents: [0.75, 1], sheetGrabberVisible: true }} />
                <Stack.Screen name="filters" options={{ presentation: 'modal', headerShown: true, title: 'Filters', headerStyle: { backgroundColor: colors.paper }, headerShadowVisible: false }} />
                <Stack.Screen name="member/[id]" options={{ ...page, title: '' }} />
                <Stack.Screen name="meeting-safely" options={{ ...page, title: 'Safety guide' }} />
                <Stack.Screen name="help" options={{ ...page, title: 'Help' }} />
              </Stack.Protected>
            </Stack>
          </>
        )
      }}
    </SessionProvider>
  )
}
