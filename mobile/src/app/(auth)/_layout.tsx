import { Stack } from 'expo-router'
import { colors, fonts } from '../../theme'

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.paper },
        headerTransparent: true,
        headerTitle: '',
        headerShadowVisible: false,
        headerTintColor: colors.ink,
        headerBackButtonDisplayMode: 'minimal',
        headerTitleStyle: { fontFamily: fonts.semibold },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="sign-in" />
    </Stack>
  )
}
