// Shown once, straight after a member finishes sign-up: their member card and a first step (as the web app's /welcome).
import { router, type Href } from 'expo-router'
import { Plus, UsersRound } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { brand } from '@lib/brand'
import { longDate } from '@lib/dates'
import { count, rules } from '@lib/rules'
import { useSession } from '@lib/session-context'
import { supabase } from '@lib/supabase'
import { useMyProfile } from '@lib/useMyProfile'
import { colors, fonts, radius, shadow, space } from '../theme'
import { Button, Card, H1, P, s as kit } from '../ui/kit'
import { go } from '../ui/links'
import { Logo } from '../ui/logo'

export default function Welcome() {
  const { session } = useSession()
  const { data } = useMyProfile(session!.user.id)
  const [plusUntil, setPlusUntil] = useState<string | null>(null)
  const name = data?.profile.display_name ?? ''
  const [since] = useState(() => new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }))

  useEffect(() => {
    supabase
      .rpc('my_welcome')
      .single<{ plus_until: string | null }>()
      .then(({ data }) => setPlusUntil(data?.plus_until ?? null))
  }, [])

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView contentContainerStyle={{ padding: space[5], gap: space[4] }}>
        <View style={{ aspectRatio: 1.586, borderRadius: radius.lg, backgroundColor: colors.accent, padding: space[5], justifyContent: 'space-between', ...shadow }} accessibilityElementsHidden>
          <View style={{ alignSelf: 'flex-start', backgroundColor: colors.paper, borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: space[2] }}>
            <Logo height={44} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View>
              <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.onAccent, opacity: 0.8 }}>Member</Text>
              <Text style={{ fontFamily: fonts.serif, fontSize: 24, color: colors.onAccent }}>{name}</Text>
            </View>
            <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: colors.onAccent, opacity: 0.9 }}>Since {since}</Text>
          </View>
        </View>
        <H1>You’re in{name ? `, ${name}` : ''}</H1>
        <P muted>Welcome to the Collective. Add your first trip to see who’s going your way.</P>
        <Card style={{ flexDirection: 'row', gap: space[3] }}>
          <UsersRound size={22} color={colors.accent} />
          <View style={{ flex: 1, gap: space[1] }}>
            <Text style={[kit.p, kit.strong]}>Here for friendship and travel</Text>
            <P muted>Be kind, meet somewhere public first, and keep it friendly.</P>
            <Button kind="link" title="Read the community rules" style={{ alignItems: 'flex-start', paddingHorizontal: 0 }} onPress={() => go('/community-rules')} />
          </View>
        </Card>
        {plusUntil && (
          <Text style={[kit.p, { color: colors.goldInk, fontFamily: fonts.semibold, textAlign: 'center' }]}>
            {brand.plusName} is on us for {count(rules.founding.plusMonths, 'month')}, until {longDate(plusUntil.slice(0, 10))}. No card needed.
          </Text>
        )}
        <View style={{ gap: space[3], marginTop: space[2] }}>
          <Button title="Add your first trip" icon={<Plus size={20} color={colors.onAccent} />} onPress={() => router.replace('/trips/new' as Href)} />
          <Button kind="secondary" title="See who’s going" onPress={() => router.replace('/trips' as Href)} />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
