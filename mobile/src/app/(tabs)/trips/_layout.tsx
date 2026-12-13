import { Stack } from 'expo-router'
import { colors, fonts } from '../../../theme'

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
    />
  )
}
