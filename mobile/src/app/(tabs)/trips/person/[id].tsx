// Read more: someone's full card, from Who's going. The iPhone version of the web app's PersonPage.
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { Ellipsis, UsersRound } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { peek } from '@lib/cache'
import { loadCard, type CardAnswer } from '@lib/card'
import { monthName, shortDates } from '@lib/dates'
import type { FeedPerson } from '@lib/feed'
import { loadExtras, type MemberExtras } from '@lib/member'
import { BOOKING, GROUP_SIZES, labelFor, MOVING, ROOM_SHARING, TRAVEL_OFTEN } from '@lib/options'
import { useSession } from '@lib/session-context'
import { wishlistOf } from '@lib/trips'
import { useMyProfile } from '@lib/useMyProfile'
import { Card, H2, Loading, P, Page, s as kit } from '../../../../ui/kit'
import { CardBack, ProfileExtras } from '../../../../ui/extras'
import { PersonHead, WhatYouShare } from '../../../../ui/person'
import { onBlocked, safetyMenu } from '../../../../ui/safety'
import { colors, fonts, radius, space } from '../../../../theme'

export default function PersonPage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { session } = useSession()
  const mine = useMyProfile(session!.user.id).data?.profile
  const person = peek<FeedPerson[]>('feed')?.find((p) => p.profile_id === id)
  const [places, setPlaces] = useState<string[]>([])
  const [extras, setExtras] = useState<MemberExtras | null>(null)
  const [answers, setAnswers] = useState<CardAnswer[] | 'error' | null>(null)
  useEffect(() => {
    void wishlistOf(id).then(setPlaces)
    void loadExtras(id).then(setExtras)
    loadCard(id).then(
      (c) => setAnswers(c.card_answers),
      () => setAnswers('error'),
    )
  }, [id])
  useEffect(() => onBlocked((blocked) => blocked === id && router.back()), [id])

  if (!person || !mine) return <Loading label="Loading their card…" />
  const name = person.display_name
  const style = extras
    ? [
        { label: 'Moving around', value: extras.moving, options: MOVING },
        { label: 'How often', value: extras.travel_often, options: TRAVEL_OFTEN },
        { label: 'Booking', value: extras.booking, options: BOOKING },
        { label: 'Group size', value: extras.group_size, options: GROUP_SIZES },
        { label: 'Room sharing', value: extras.room_sharing ?? null, options: ROOM_SHARING },
      ].filter((r) => r.value)
    : []

  return (
    <>
      <Stack.Screen
        options={{
          title: `${name}’s card`,
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel={`Block or report ${name}`} hitSlop={10} onPress={() => safetyMenu(id, name)}>
              <Ellipsis size={22} color={colors.inkSoft} />
            </Pressable>
          ),
        }}
      />
      <Page>
        <PersonHead person={person} myHome={mine.home_city?.name ?? null} big />
        {extras?.headline && <P style={{ fontFamily: fonts.serif, fontSize: 20 }}>“{extras.headline}”</P>}
        {person.travelling_with && (
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
            <UsersRound size={20} color={colors.inkSoft} />
            <P>Travels with: {person.travelling_with}</P>
          </View>
        )}
        <Card>
          <WhatYouShare person={person} extras={extras} mine={mine} />
        </Card>
        {extras && (extras.photo_book.length > 0 || Object.keys(extras.holiday_prefs ?? {}).length > 0) && (
          <Card style={{ gap: space[3] }}>
            <ProfileExtras extras={extras} name={name} />
          </Card>
        )}
        {person.trips.length > 0 && (
          <Card style={{ gap: space[3] }}>
            <H2>Trips you have in common</H2>
            {person.trips.map((t) => (
              <View key={t.city + t.start}>
                <Text style={kit.strong}>
                  {t.city} · {t.days ? `together ${shortDates(t.days.start, t.days.end)}` : monthName(t.start)}
                </Text>
                <Text style={kit.hint}>{t.exact ? `Their dates ${shortDates(t.start, t.end)}` : t.overlap ? 'There at the same time as you' : 'Near your dates'}</Text>
              </View>
            ))}
          </Card>
        )}
        {places.length > 0 && (
          <Card style={{ gap: space[3] }}>
            <H2>Places they’d love to go</H2>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
              {places.map((place) => {
                const shared = person.shared_places.includes(place)
                return (
                  <View key={place} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: shared ? colors.goldTint : colors.paperTint }}>
                    <Text style={[kit.hint, { color: colors.ink }]}>
                      {place}
                      {shared && ' · you too'}
                    </Text>
                  </View>
                )
              })}
            </View>
          </Card>
        )}
        <Card style={{ gap: space[3] }}>
          <H2>In their words</H2>
          {answers === null ? (
            <P muted>Loading their answers…</P>
          ) : answers === 'error' ? (
            <P muted>We couldn’t load this just now.</P>
          ) : (
            <CardBack name={name} answers={answers} />
          )}
        </Card>
        {style.length > 0 && (
          <Card style={{ gap: space[3] }}>
            <H2>Their travel style</H2>
            {style.map((r) => (
              <View key={r.label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3] }}>
                <Text style={kit.hint}>{r.label}</Text>
                <Text style={[kit.p, { flexShrink: 1, textAlign: 'right' }]}>{labelFor(r.options as readonly { value: string; label: string }[], r.value)}</Text>
              </View>
            ))}
          </Card>
        )}
      </Page>
    </>
  )
}
