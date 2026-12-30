// Me: you at the top, what's left to add, how you travel, then your account and the safety guides.
// The iPhone version of the web app's /profile.
import { router, Stack, useFocusEffect } from 'expo-router'
import { BadgeCheck, Ban, BookOpen, Camera, Coffee, Eye, FileText, Flag, LifeBuoy, Lock, Pencil, Settings, Share2, ShieldCheck, SlidersHorizontal } from 'lucide-react-native'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { brand } from '@lib/brand'
import { peek, remember } from '@lib/cache'
import { interestedInText } from '@lib/filters'
import { stepLink } from '@lib/onboarding'
import { ageFromDate, ageLabel, BUDGETS, GROUP_SIZES, labelFor, MOVING, PACES, ROOM_SHARING, TRAVEL_OFTEN, TRAVEL_STYLES } from '@lib/options'
import { listInterests, type Interest, type MyProfile } from '@lib/profile'
import { useSession } from '@lib/session-context'
import { listMyTrips } from '@lib/trips'
import { useMyProfile } from '@lib/useMyProfile'
import { verifiedIds } from '@lib/verify'
import { CardBack, HolidayChips } from '../../../ui/extras'
import { Avatar, Button, Card, H2, Label, Loading, Notice, P, Page, Row, s as kit, tap } from '../../../ui/kit'
import { go } from '../../../ui/links'
import { Monogram } from '../../../ui/logo'
import { MeetPrompts, RecommendCard, Strength, TeamNotices } from '../../../ui/prompts'
import { colors, fonts, radius, space } from '../../../theme'

const icon = { size: 22, color: colors.inkSoft }

export default function Me() {
  const { session } = useSession()
  const { data, error, reload } = useMyProfile(session!.user.id)
  // Back from editing: show what changed.
  useFocusEffect(
    useCallback(() => {
      void reload()
    }, [reload]),
  )
  if (error) return <Notice text={error} />
  if (!data) return <Loading label="Loading your profile…" />
  const { profile } = data
  return (
    <>
      <Stack.Screen options={{ title: 'Me', headerLargeTitleEnabled: true }} />
      <Page>
        <TeamNotices />
        <Card style={{ gap: space[4] }}>
          <View style={{ flexDirection: 'row', gap: space[4], alignItems: 'center' }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Change your photo" onPress={() => go(stepLink('photo'))}>
              <Avatar name={profile.display_name ?? '?'} path={profile.photo_path} size={84} rounded={42} />
              <View
                style={{
                  position: 'absolute',
                  right: -2,
                  bottom: -2,
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: colors.accent,
                  borderWidth: 2,
                  borderColor: colors.card,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Camera size={15} color={colors.onAccent} />
              </View>
            </Pressable>
            <View style={{ flex: 1, gap: 2 }}>
              <H2>{profile.display_name}</H2>
              <P muted>
                {profile.birth_date ? ageFromDate(profile.birth_date) : ageLabel(profile.birth_year)} · {profile.home_city ? profile.home_city.name : 'Home not set'}
              </P>
              {profile.member_number && <Text style={[kit.hint, { color: colors.goldInk, fontFamily: fonts.semibold }]}>Founding member No. {profile.member_number}</Text>}
              <Button
                kind="link"
                title={profile.photo_path ? 'Change photo' : 'Add a photo'}
                style={{ alignItems: 'flex-start', paddingHorizontal: 0, minHeight: 32 }}
                onPress={() => go(stepLink('photo'))}
              />
            </View>
          </View>
          {profile.headline && <P style={{ fontFamily: fonts.serif, fontSize: 19 }}>“{profile.headline}”</P>}
          {profile.bio && <P>{profile.bio}</P>}
          <Button kind="secondary" title="See your card as others do" icon={<Eye size={19} color={colors.ink} />} onPress={() => router.push('/me/preview')} />
          <Button kind="link" title="Edit name, photo and a few words" onPress={() => go(stepLink('basics'))} />
        </Card>
        <ProfileDetails data={data} />

        <VerifyRow userId={profile.id} />

        <Card style={{ padding: 0 }}>
          <Row title={brand.plusName} detail="What it adds, and your plan" icon={<Monogram size={26} />} onPress={() => router.push('/me/plus')} last />
        </Card>

        <Label>Your account</Label>
        <Card style={{ padding: 0 }}>
          <Row title="Filters" detail="Who you see on Trips" icon={<SlidersHorizontal {...icon} />} onPress={() => router.push('/filters')} />
          <Row title="Settings" detail="Account, password and email" icon={<Settings {...icon} />} onPress={() => router.push('/me/settings')} />
          <Row title="Privacy choices" icon={<Lock {...icon} />} onPress={() => router.push('/me/privacy')} />
          <Row title="Blocked members" icon={<Ban {...icon} />} onPress={() => router.push('/me/blocked')} last />
        </Card>

        <Label>Safety guides</Label>
        <Card style={{ padding: 0 }}>
          <Row title="Meeting up safely" icon={<Coffee {...icon} />} onPress={() => router.push('/meeting-safely')} />
          <Row title="Tell someone you trust" icon={<Share2 {...icon} />} onPress={() => router.push('/meeting-safely')} />
          <Row title="Community rules" icon={<ShieldCheck {...icon} />} onPress={() => go('/community-rules')} />
          <Row title="Report someone" icon={<Flag size={22} color={colors.danger} />} onPress={() => router.push('/me/safety')} danger />
          <Row title="Help" icon={<LifeBuoy {...icon} />} onPress={() => router.push('/help')} last />
        </Card>

        <RecommendCard />

        <Label>The small print</Label>
        <Card style={{ padding: 0 }}>
          <Row title="Terms of use" icon={<FileText {...icon} />} onPress={() => go('/terms')} />
          <Row title="Privacy notice" icon={<BookOpen {...icon} />} onPress={() => go('/privacy')} last />
        </Card>
      </Page>
    </>
  )
}

/** Get verified: the same card as the web app's profile, as a row. */
function VerifyRow({ userId }: { userId: string }) {
  const [verified, setVerified] = useState<boolean | null>(null)
  useFocusEffect(
    useCallback(() => {
      verifiedIds([userId]).then(
        (s) => setVerified(s.has(userId)),
        () => setVerified(null),
      )
    }, [userId]),
  )
  if (verified === null) return null
  return (
    <Card style={{ padding: 0 }}>
      <Row
        title={verified ? 'You’re verified' : 'Get verified'}
        detail={verified ? 'Members see the badge on your card.' : 'Passport or driving licence.'}
        icon={<BadgeCheck size={22} color={verified ? colors.goldInk : colors.accent} />}
        onPress={() => go('/verify-id')}
        last
      />
    </Card>
  )
}

/** A card with a serif title and an Edit link on the right. */
function Section({ title, edit, children }: { title: string; edit?: () => void; children: ReactNode }) {
  return (
    <Card style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <H2 style={{ fontSize: 21 }}>{title}</H2>
        {edit && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${title.toLowerCase()}`}
            hitSlop={10}
            onPress={() => {
              tap()
              edit()
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
          >
            <Pencil size={15} color={colors.accent} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.accent }}>Edit</Text>
          </Pressable>
        )}
      </View>
      {children}
    </Card>
  )
}

/** Their profile as others see it, plus anything waiting for them. */
function ProfileDetails({ data }: { data: MyProfile }) {
  const [interests, setInterests] = useState<Interest[]>(() => peek('interests') ?? [])
  const [hasTrip, setHasTrip] = useState<boolean | null>(() => {
    const trips = peek<unknown[] | null>('trips')
    return trips === undefined ? null : !!trips?.length
  })
  useEffect(() => {
    remember('trips', listMyTrips()).then(
      (t) => setHasTrip(!!t?.length),
      () => setHasTrip(false),
    )
    remember('interests', listInterests()).then(setInterests, () => undefined)
  }, [])
  const { profile, interestIds, preferences } = data
  const mine = interests.filter((i) => interestIds.includes(i.id)).map((i) => i.label)
  const style = [
    { label: 'Budget', value: labelFor(BUDGETS, profile.budget) },
    { label: 'Planning', value: labelFor(TRAVEL_STYLES, profile.travel_style) },
    { label: 'Pace', value: labelFor(PACES, profile.pace) },
    { label: 'Moving around', value: labelFor(MOVING, profile.moving) },
    { label: 'How often', value: labelFor(TRAVEL_OFTEN, profile.travel_often) },
    { label: 'Group size', value: labelFor(GROUP_SIZES, profile.group_size) },
    { label: 'Room sharing', value: labelFor(ROOM_SHARING, profile.room_sharing) },
  ].filter((r) => r.value !== 'Not set')
  const who = interestedInText(preferences.genders)
  return (
    <>
      {hasTrip !== null && <Strength profile={profile} interestCount={interestIds.length} hasTrip={hasTrip} card={data.card} />}
      <MeetPrompts />
      <Section title="Interests" edit={() => go(stepLink('interests'))}>
        {mine.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            {mine.map((label) => (
              <View key={label} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.paperTint }}>
                <Text style={[kit.hint, { color: colors.ink }]}>{label}</Text>
              </View>
            ))}
          </View>
        ) : (
          <P muted>Not added yet.</P>
        )}
      </Section>
      <Section title="How I travel" edit={() => go(stepLink('travel'))}>
        {!style.length && <P muted>Add your budget, pace and planning style.</P>}
        {style.map((r) => (
          <View key={r.label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3] }}>
            <Text style={kit.hint}>{r.label}</Text>
            <Text style={[kit.p, { flexShrink: 1, textAlign: 'right' }]}>{r.value}</Text>
          </View>
        ))}
        {/* Who they'd like to travel with sits in the same list, so it isn't a card of its own (Lewis, 30 Dec). */}
        <Pressable accessibilityRole="link" onPress={() => router.push('/filters')} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3] }}>
          <Text style={kit.hint}>Travelling with</Text>
          <Text style={[kit.p, { flexShrink: 1, textAlign: 'right', color: colors.accent }]}>{who === 'Everyone' ? 'Anyone' : who}</Text>
        </Pressable>
      </Section>
      {data.more && Object.keys(data.more.holiday_prefs).length > 0 && (
        <Section title="Holiday preferences" edit={() => go(stepLink('travel'))}>
          <HolidayChips prefs={data.more.holiday_prefs} />
        </Section>
      )}
      {data.card && (
        <Section title="Places and your card" edit={() => go(stepLink('wishlist'))}>
          <CardBack name={profile.display_name ?? ''} answers={data.card.card_answers} mine />
        </Section>
      )}
    </>
  )
}
