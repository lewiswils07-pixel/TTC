// Me: "Your profile", what's left to add, Get verified, how you travel, then your account and the safety guides.
// The iPhone version of the web app's /profile, in the same order (Lewis, 30 Dec: make both the same).
import { router, useFocusEffect } from 'expo-router'
import { BadgeCheck, Ban, ChevronRight, Camera, Coffee, Eye, Flag, Gem, Lock, Pencil, Settings, Share2, ShieldCheck, SlidersHorizontal } from 'lucide-react-native'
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
import { HolidayChips } from '../../../ui/extras'
import { Avatar, Button, Card, H2, Label, Loading, Notice, P, Page, PageTitle, Row, s as kit, tap } from '../../../ui/kit'
import { go } from '../../../ui/links'
import { MeetPrompts, RecommendCard, Strength, TeamNotices } from '../../../ui/prompts'
import { colors, fonts, radius, space } from '../../../theme'

const icon = { size: 20, color: colors.inkSoft }
const styleRow = { flexDirection: 'row', justifyContent: 'space-between', gap: space[3], paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line } as const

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
      <Page>
        <PageTitle>Your profile</PageTitle>
        <TeamNotices />
        <Card style={{ gap: space[4] }}>
          <View style={{ flexDirection: 'row', gap: space[4], alignItems: 'center' }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Change your photo" onPress={() => go(stepLink('photo'))}>
              <Avatar name={profile.display_name ?? '?'} path={profile.photo_path} size={104} rounded={14} />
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
                kind="plain"
                title={profile.photo_path ? 'Change photo' : 'Add a photo'}
                style={{ alignItems: 'flex-start', paddingHorizontal: 0, minHeight: 32 }}
                onPress={() => go(stepLink('photo'))}
              />
            </View>
          </View>
          {profile.headline && <P style={{ fontFamily: fonts.serif, fontSize: 19 }}>“{profile.headline}”</P>}
          {profile.bio && <P>{profile.bio}</P>}
          <Button
            kind="secondary"
            title="See your card as others do"
            icon={<Eye size={19} color={colors.ink} />}
            style={{ backgroundColor: colors.paperTint, borderColor: colors.line }}
            onPress={() => router.push('/me/preview')}
          />
        </Card>
        <ProfileDetails data={data} />

        {/* Sodalis+ in gold, as on the web app. No prices or upgrade wording on iPhone (Apple). */}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            tap()
            router.push('/me/plus')
          }}
          style={({ pressed }) => [
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              padding: space[4],
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.gold,
              backgroundColor: colors.goldTint,
              marginTop: space[2],
            },
            pressed && { opacity: 0.8 },
          ]}
        >
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Gem size={20} color={colors.brandGold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.goldInk }}>{brand.plusName}</Text>
            <Text style={kit.hint}>What it adds, and your plan</Text>
          </View>
          <ChevronRight size={20} color={colors.goldInk} />
        </Pressable>

        {/* Help, terms and privacy live in Settings, as on the web app. */}
        <Label>Your account</Label>
        <Card style={{ padding: 0 }}>
          <Row title="Filters" icon={<SlidersHorizontal {...icon} />} onPress={() => router.push('/filters')} />
          <Row title="Settings" icon={<Settings {...icon} />} onPress={() => router.push('/me/settings')} />
          <Row title="Privacy choices" icon={<Lock {...icon} />} onPress={() => router.push('/me/privacy')} />
          <Row title="Blocked members" icon={<Ban {...icon} />} onPress={() => router.push('/me/blocked')} last />
        </Card>

        <Label>Safety guides</Label>
        <Card style={{ padding: 0 }}>
          <Row title="Meeting up safely" icon={<Coffee {...icon} />} onPress={() => router.push('/meeting-safely')} />
          <Row title="Tell someone you trust" icon={<Share2 {...icon} />} onPress={() => router.push('/meeting-safely')} />
          <Row title="Community rules" icon={<ShieldCheck {...icon} />} onPress={() => go('/community-rules')} />
          <Row title="Report someone" icon={<Flag {...icon} />} onPress={() => router.push('/me/safety')} last />
        </Card>

        <RecommendCard />
      </Page>
    </>
  )
}

/** Get verified: the same card as the web app's profile (icon, words and Check my ID), just under Finish your profile. */
function VerifyCard({ userId }: { userId: string }) {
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
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: verified ? colors.goldTint : colors.accentTint, alignItems: 'center', justifyContent: 'center' }}>
        <BadgeCheck size={22} color={verified ? colors.goldInk : colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[kit.p, kit.strong]}>{verified ? 'You’re verified' : 'Get verified'}</Text>
        <Text style={kit.hint}>{verified ? 'Members see the badge on your card.' : 'Passport or driving licence.'}</Text>
      </View>
      {!verified && <Button title="Check my ID" style={{ minHeight: 40, paddingHorizontal: space[4] }} onPress={() => go('/verify-id')} />}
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
            <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.accent }}>Edit</Text>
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
      <VerifyCard userId={profile.id} />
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
        {/* Label on the left, answer in bold on the right, a line between each (as the web app's .style-rows). */}
        <View>
          {style.map((r) => (
            <View key={r.label} style={styleRow}>
              <Text style={[kit.p, { color: colors.muted }]}>{r.label}</Text>
              <Text style={[kit.p, { flexShrink: 1, textAlign: 'right', fontFamily: fonts.semibold }]}>{r.value}</Text>
            </View>
          ))}
          {/* Who they'd like to travel with sits in the same list, so it isn't a card of its own (Lewis, 30 Dec). */}
          <Pressable accessibilityRole="link" onPress={() => router.push('/filters')} style={[styleRow, { borderBottomWidth: 0 }]}>
            <Text style={[kit.p, { color: colors.muted }]}>Travelling with</Text>
            <Text style={[kit.p, { flexShrink: 1, textAlign: 'right', fontFamily: fonts.semibold, color: colors.accent }]}>{who === 'Everyone' ? 'Anyone' : who}</Text>
          </Pressable>
        </View>
      </Section>
      {data.more && Object.keys(data.more.holiday_prefs).length > 0 && (
        <Section title="Holiday preferences" edit={() => go(stepLink('travel'))}>
          <HolidayChips prefs={data.more.holiday_prefs} />
        </Section>
      )}
    </>
  )
}
