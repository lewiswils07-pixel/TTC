import { Stack } from 'expo-router'
import { colors, fonts } from '../../../theme'

// A screen opened straight from elsewhere still has the tab's first screen under it, for Back.
export const unstable_settings = { initialRouteName: 'index' }

export default function TabStack() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.paper },
        headerTintColor: colors.accent,
        headerStyle: { backgroundColor: colors.paper },
        headerShadowVisible: false,
        headerLargeTitleEnabled: false,
        headerTitleStyle: { fontFamily: fonts.semibold, color: colors.ink },
        headerLargeTitleStyle: { fontFamily: fonts.serif, color: colors.ink },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      {/* Connections, Groups and Requests are one page with three tabs along the top, as on the web app,
          so they swap in place without a top bar or a slide. */}
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="groups/index" options={{ headerShown: false, animation: 'none' }} />
      <Stack.Screen name="requests" options={{ headerShown: false, animation: 'none' }} />
    </Stack>
  )
}
