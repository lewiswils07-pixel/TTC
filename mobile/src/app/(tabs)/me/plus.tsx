// Sodalis+: what it adds and, if they have it, until when. No prices and no way to buy here:
// Apple only allows paid plans in iPhone apps through its own in-app purchase.
import { Stack } from 'expo-router'
import { Check } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Alert, Text, View } from 'react-native'
import { brand } from '@lib/brand'
import { messageOf } from '@lib/errors'
import { plusUntil, stopMyPlus } from '@lib/plan'
import { count, rules } from '@lib/rules'
import { Button, Card, H1, H2, Label, Loading, Notice, P, Page, s as kit } from '../../../ui/kit'
import { Monogram } from '../../../ui/logo'
import { colors, fonts, space } from '../../../theme'

export default function Plus() {
  const [until, setUntil] = useState<string | null | undefined | 'loading'>('loading')
  const [error, setError] = useState<string | null>(null)
  const [stopped, setStopped] = useState(false)
  useEffect(() => {
    plusUntil().then(setUntil, () => setUntil(undefined))
  }, [])

  function stop() {
    Alert.alert(`Stop ${brand.plusName} now?`, 'You’ll move to the free plan straight away. Your connections, chats and trips all stay.', [
      { text: `Keep ${brand.plusName}`, style: 'cancel' },
      {
        text: `Stop ${brand.plusName}`,
        style: 'destructive',
        onPress: () =>
          stopMyPlus().then(
            () => {
              setUntil(undefined)
              setStopped(true)
            },
            (e) => setError(messageOf(e)),
          ),
      },
    ])
  }

  if (until === 'loading') return <Loading label={`Loading ${brand.plusName}…`} />
  const has = until !== undefined
  const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  // The same lists as the web app's Sodalis+ page (../app/src/routes/profile/PlusPanel.tsx).
  const perks = [
    { title: 'Unlimited connection requests', text: 'Say hello to as many members as you like.' },
    { title: 'Unlimited trip plans', text: 'Plan as many trips together as you want.' },
    { title: 'Every group for you', text: `Join as many interest and destination groups as you like, not just ${rules.groups.suggestedFree}.` },
    { title: 'Holiday preference filters', text: 'Find people who like the same kind of stay, length and season.' },
    { title: 'Popular groups', text: `See where members are heading, and start up to ${count(rules.groups.maxOwnedPlus, 'group')} at once.` },
    { title: 'Search members’ tips', text: 'Search and filter tips for every place.' },
  ]
  const free = [
    'Add your trips and see who’s going',
    `${count(rules.requests.perWeekFree, 'connection request')} a week`,
    'Chat with everyone you connect with',
    `Join open travel groups, and start ${count(rules.groups.maxOwnedFree, 'group')} of your own`,
    `Join ${count(rules.groups.suggestedFree, 'group')} for your interests and trips`,
    'See the exact days you overlap with other members',
    'Filters for gender, age, distance, pace and budget',
    'Members’ tips for every place',
    'All the safety tools',
  ]
  return (
    <>
      <Stack.Screen options={{ title: brand.plusName }} />
      <Page>
        <View style={{ alignItems: 'center', gap: space[2], paddingVertical: space[4] }}>
          <Monogram size={84} />
          <H1>{brand.plusName}</H1>
          <P muted style={{ textAlign: 'center' }}>
            More ways to find good company for every trip.
          </P>
        </View>
        {has && (
          <Card style={{ gap: space[3] }}>
            <Text style={{ fontFamily: fonts.bold, color: colors.goldInk }}>You have {brand.plusName}</Text>
            <H2>{until ? `Free until ${date(until)}` : 'Yours, with no end date'}</H2>
            {until && <P muted>When the free months end, you move to the free plan on your own. We never ask for a card, so there’s nothing to cancel.</P>}
            <Button kind="secondary" title={`Stop ${brand.plusName} now`} onPress={stop} />
          </Card>
        )}
        {stopped && <Notice kind="info" text="You’re on the free plan now." />}
        <Notice text={error} />
        <Label>Free for everyone</Label>
        <Card style={{ gap: space[3] }}>
          {free.map((f) => (
            <View key={f} style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
              <Check size={18} color={colors.success} style={{ marginTop: 3 }} />
              <P style={{ flex: 1 }}>{f}</P>
            </View>
          ))}
        </Card>
        <Label>{brand.plusName} adds</Label>
        <Card style={{ gap: space[4] }}>
          {perks.map((p) => (
            <View key={p.title} style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                <Check size={16} color={colors.goldInk} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={kit.strong}>{p.title}</Text>
                <P muted>{p.text}</P>
              </View>
            </View>
          ))}
        </Card>
        <P muted style={{ textAlign: 'center' }}>
          No pressure. The Collective is yours to enjoy for free, whatever you decide.
        </P>
      </Page>
    </>
  )
}
