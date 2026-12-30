// "Groups for you" (club-run groups for your trips and interests) and, for Sodalis+ members, "Popular right now"
// (as the web app's SuggestedGroups and PopularGroups). On iPhone there's no upgrade link.
import { router, type Href } from 'expo-router'
import { useEffect, useState, type ReactNode } from 'react'
import { Pressable, Text, View, type ViewStyle } from 'react-native'
import { brand } from '@lib/brand'
import { peek, remember } from '@lib/cache'
import { messageOf } from '@lib/errors'
import { groupCount } from '@lib/groupLook'
import { afterJoining, joinSuggestedGroup, suggestedGroups, SUGGESTED_FREE, type SuggestedGroup } from '@lib/groups'
import { hasPlus } from '@lib/plan'
import { popularDestinations, type PopularPlace } from '@lib/trips'
import { colors, fonts, radius, space } from '../../theme'
import { CityPhoto } from '../../ui/cityphoto'
import { GroupArt } from '../../ui/groupart'
import { Badge, Button, Label, Notice, P, s as kit } from '../../ui/kit'
import { href } from '../../ui/links'

const PLUS_SHOWN = 6

export function SuggestedGroups({ joined }: { joined: number }) {
  const [groups, setGroups] = useState<SuggestedGroup[] | null>(null)
  const [plus, setPlus] = useState<boolean | null>(null)
  const [all, setAll] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    suggestedGroups().then(setGroups, () => setGroups([]))
    hasPlus().then(setPlus, () => setPlus(false))
  }, [])
  if (!groups?.length || plus === null) return null
  const freeLeft = Math.max(SUGGESTED_FREE - joined, 0)
  const shown = plus ? (all ? groups : groups.slice(0, PLUS_SHOWN)) : groups.slice(0, freeLeft)
  if (!shown.length) return null

  async function join(g: SuggestedGroup) {
    const key = `${g.kind}-${g.topic_id}`
    setBusy(key)
    setError(null)
    try {
      const id = await joinSuggestedGroup(g)
      router.push(`${href(await afterJoining(id))}?joined=${encodeURIComponent(`You’ve joined ${g.name}.`)}` as Href)
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <View style={{ gap: space[3] }}>
      <Label>Groups for you</Label>
      <P muted>For your trips and interests, plus popular places.</P>
      <Notice text={error} />
      <View style={tiles}>
        {shown.map((g) => {
          const key = `${g.kind}-${g.topic_id}`
          const place = g.name.replace(/ travellers$/, '')
          return (
            <Tile
              key={key}
              art={g.kind === 'place' ? <CityPhoto city={place} country={g.country_code} width={400} code style={artStyle} /> : <GroupArt name={g.name} style={artStyle} />}
              title={g.kind === 'place' ? place : g.name}
              detail={groupCount(g)}
              action={busy === key ? 'Joining…' : 'Join'}
              actionLabel={`Join ${g.name}`}
              disabled={busy === key}
              onPress={() => void join(g)}
            />
          )
        })}
      </View>
      {plus && groups.length > PLUS_SHOWN && <Button kind="link" title={all ? 'Show fewer' : `Show all ${groups.length}`} onPress={() => setAll((a) => !a)} />}
    </View>
  )
}

const SHOWN = 4

/** Sodalis+ members: places members are heading now, each a tap away from starting a trip group there. */
export function PopularGroups({ canStart }: { canStart: boolean }) {
  const [plus, setPlus] = useState<boolean | null>(null)
  const [places, setPlaces] = useState<PopularPlace[] | undefined>(() => peek('popular'))
  const [all, setAll] = useState(false)
  useEffect(() => {
    hasPlus().then(setPlus, () => setPlus(false))
    remember('popular', popularDestinations()).then(setPlaces, () => setPlaces([]))
  }, [])
  if (!plus || !places?.length) return null
  return (
    <View style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <Label>Popular right now</Label>
        <Badge text={brand.plusName} gold />
      </View>
      <P muted>Where members are heading now.</P>
      <View style={tiles}>
        {(all ? places : places.slice(0, SHOWN)).map((p) => (
          <Tile
            key={p.city_id}
            art={<CityPhoto city={p.city} country={p.country_code} width={400} code style={artStyle} />}
            title={p.city}
            detail={`${p.members} going`}
            action={canStart ? 'Start a group' : undefined}
            actionLabel={`Start a group for ${p.city}`}
            onPress={() => router.push(`/chats/groups/new?city=${encodeURIComponent(JSON.stringify({ id: p.city_id, name: p.city, country_code: p.country_code }))}` as Href)}
          />
        ))}
      </View>
      {places.length > SHOWN && <Button kind="link" title={all ? 'Show fewer' : `Show all ${places.length}`} onPress={() => setAll((a) => !a)} />}
    </View>
  )
}

/** Picture tiles, two to a row (Lewis, 30 Dec: more imagery, even alignment), as the web app's .group-tiles. */
const tiles: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space[3] }
const artStyle: ViewStyle = { width: '100%', aspectRatio: 4 / 3, borderRadius: 12 }

function Tile({
  art,
  title,
  detail,
  action,
  actionLabel,
  disabled,
  onPress,
}: {
  art: ReactNode
  title: string
  detail: string
  action?: string
  actionLabel: string
  disabled?: boolean
  onPress: () => void
}) {
  return (
    <View style={{ width: '48.5%', gap: 10, padding: 8, paddingBottom: 10, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card }}>
      {art}
      <View style={{ gap: 2, minHeight: 40, paddingHorizontal: 4 }}>
        <Text style={[kit.p, kit.strong, { fontSize: 15 }]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[kit.hint, { fontSize: 13 }]}>{detail}</Text>
      </View>
      {action && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          disabled={disabled}
          onPress={onPress}
          style={({ pressed }) => ({
            minHeight: 38,
            marginTop: 'auto',
            borderRadius: radius.pill,
            borderWidth: 1.5,
            borderColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? colors.accentTint : 'transparent',
            opacity: disabled ? 0.5 : 1,
          })}
        >
          <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.accent }}>{action}</Text>
        </Pressable>
      )}
    </View>
  )
}
