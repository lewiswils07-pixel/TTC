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
      {/* The first screen carries its own top row (logo and Filters), as on the web app. */}
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  )
}
