// Setting up a profile after joining (2 short steps), and editing it later (3 steps, opened from Me).
// Same steps, order and rules as the web app's /onboarding.
import { router, useLocalSearchParams, type Href } from 'expo-router'
import { ChevronLeft, UsersRound } from 'lucide-react-native'
import { useEffect, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { remember } from '@lib/cache'
import { firstUnfinishedStep, STEP } from '@lib/onboarding'
import { finishOnboarding, listInterests, type Interest } from '@lib/profile'
import { useSession } from '@lib/session-context'
import { useMyProfile } from '@lib/useMyProfile'
import { BasicsStep } from '../screens/onboarding/basics'
import { TravelStep } from '../screens/onboarding/travel'
import { WishStep } from '../screens/onboarding/wish'
import { colors, fonts, radius, space } from '../theme'
import { href } from '../ui/links'
import { Button, H1, Loading, Notice, P, tap } from '../ui/kit'
import { Monogram } from '../ui/logo'

const STEPS = [
  { title: 'About you', heading: 'About you', intro: 'Other members see your first name, age and home town. Your date of birth and email always stay private.' },
  { title: 'Interests', heading: 'What do you love doing?', intro: 'This helps you find people who’d enjoy the same trip. Change it any time.' },
  { title: 'Your wish list', heading: 'Where would you love to go?', intro: 'Add a few places. Members who dream of the same ones will see you share them.' },
] as const
const TOTAL = STEPS.length
const SIGNUP_STEPS = 2

export default function Onboarding() {
  const { session } = useSession()
  const userId = session!.user.id
  const { data, error, reload } = useMyProfile(userId)
  const [interests, setInterests] = useState<Interest[] | null>(null)
  const params = useLocalSearchParams<{ step?: string; return?: string }>()

  useEffect(() => {
    remember('interests', listInterests()).then(setInterests, () => setInterests([]))
  }, [])

  if (error)
    return (
      <SafeAreaView style={{ flex: 1, padding: space[4], gap: space[4] }}>
        <Notice text={error} />
        <Button title="Try again" onPress={() => void reload()} />
      </SafeAreaView>
    )
  if (!data || !interests) return <Loading label="Loading your profile…" />

  const requested = Number(params.step)
  const firstTime = !data.profile.onboarded_at
  // A new member can't skip ahead to the wish list: sign-up ends after step 2.
  const step = requested >= 1 && requested <= (firstTime ? SIGNUP_STEPS : TOTAL) ? requested : firstUnfinishedStep(data)
  const next = async () => {
    if (firstTime && step >= SIGNUP_STEPS) {
      await finishOnboarding()
      await reload()
      return router.replace('/welcome')
    }
    await reload()
    // Opened from elsewhere (like Connect asking for a photo): go back there.
    const back = params.return
    if (back?.startsWith('/') && !back.startsWith('//')) return router.dismissTo(href(back))
    if (firstTime) router.setParams({ step: String(step + 1) })
    else if (router.canGoBack()) router.back()
    else router.replace('/me' as Href)
  }
  const back = firstTime ? (step > 1 ? () => router.setParams({ step: String(step - 1) }) : undefined) : () => (router.canGoBack() ? router.back() : router.replace('/me' as Href))

  return (
    <StepFrame key={step} step={step} signingUp={firstTime} onBack={back}>
      {step === STEP.basics && <BasicsStep userId={userId} data={data} onDone={next} />}
      {step === STEP.travel && <TravelStep userId={userId} data={data} interests={interests} onDone={next} />}
      {step === STEP.wishlist && <WishStep userId={userId} data={data} onDone={next} />}
    </StepFrame>
  )
}

function StepFrame({ step, signingUp, onBack, children }: { step: number; signingUp: boolean; onBack?: () => void; children: ReactNode }) {
  const { title, heading, intro } = STEPS[step - 1]
  // The first screen of sign-up welcomes them and says plainly what the Collective is for (Claude Design, 15 Oct).
  const welcome = signingUp && step === STEP.basics
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[3], height: 52 }}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={10}
            onPress={() => {
              tap()
              onBack()
            }}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <ChevronLeft size={28} color={colors.accent} />
          </Pressable>
        ) : (
          <View style={{ width: 44 }} />
        )}
        <Text style={{ flex: 1, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 15, color: colors.muted }}>
          {signingUp ? `Step ${step} of ${SIGNUP_STEPS} · ${title}` : 'Edit your profile'}
        </Text>
        <View style={{ width: 44, alignItems: 'center' }}>
          <Monogram size={34} />
        </View>
      </View>
      {signingUp && (
        <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: space[4] }} accessibilityElementsHidden>
          {Array.from({ length: SIGNUP_STEPS }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < step ? colors.accent : colors.line }} />
          ))}
        </View>
      )}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: space[4], paddingBottom: space[7] * 2, gap: space[4] }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {welcome && (
          <View
            style={{
              flexDirection: 'row',
              alignSelf: 'flex-start',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: radius.pill,
              backgroundColor: colors.accentTint,
            }}
          >
            <UsersRound size={16} color={colors.accentDeep} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.accentDeep }}>Friendship and travel · not dating</Text>
          </View>
        )}
        <H1>{welcome ? 'Welcome to the Collective' : heading}</H1>
        <P muted>{welcome ? 'Meet people going where you’re going, and find good company for the trip. Let’s start with the basics.' : intro}</P>
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}
