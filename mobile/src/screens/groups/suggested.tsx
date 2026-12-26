// "Groups for you" (club-run groups for your trips and interests) and, for Sodalis+ members, "Popular right now"
// (as the web app's SuggestedGroups and PopularGroups). On iPhone there's no upgrade link.
import { router, type Href } from 'expo-router'
import { Sparkles } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { brand } from '@lib/brand'
import { peek, remember } from '@lib/cache'
import { messageOf } from '@lib/errors'
import { afterJoining, joinSuggestedGroup, suggestedGroups, SUGGESTED_FREE, type SuggestedGroup } from '@lib/groups'
import { hasPlus } from '@lib/plan'
import { popularDestinations, type PopularPlace } from '@lib/trips'
import { colors, radius, space } from '../../theme'
import { CityPhoto } from '../../ui/cityphoto'
import { Badge, Button, Card, Label, Notice, P, s as kit } from '../../ui/kit'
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
      <P muted>Based on your trips and interests. Join in one tap and say hello in the group chat.</P>
      <Notice text={error} />
      {shown.map((g) => {
        const key = `${g.kind}-${g.topic_id}`
        const count = g.members > 0 ? `${g.members} ${g.members === 1 ? 'member' : 'members'}` : g.fans > 1 ? `${g.fans} members ${g.kind === 'place' ? 'have trips here' : 'like this'} · be the first in the group` : 'Be the first to join'
        return (
          <Card key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            {g.kind === 'place' ? (
              <CityPhoto city={g.name.replace(/ travellers$/, '')} country={g.country_code} width={120} code style={{ width: 56, height: 56, borderRadius: radius.md }} />
            ) : (
              <View style={{ width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' }}>
                <Sparkles size={22} color={colors.goldInk} />
              </View>
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[kit.p, kit.strong]}>{g.name}</Text>
              <Text style={kit.hint}>{count}</Text>
              <Text style={kit.hint}>{g.reason}</Text>
            </View>
            <Button
              kind="secondary"
              title={busy === key ? 'Joining…' : 'Join'}
              disabled={busy === key}
              accessibilityLabel={`Join ${g.name}`}
              style={{ minHeight: 40, borderColor: colors.accent }}
              onPress={() => void join(g)}
            />
          </Card>
        )
      })}
      {plus && groups.length > PLUS_SHOWN && <Button kind="link" title={all ? 'Show fewer' : `Show all ${groups.length}`} onPress={() => setAll((a) => !a)} />}
    </View>
  )
}

const SHOWN = 3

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
      <P muted>Where members are heading now, so you can start a group for one.</P>
      <Card style={{ padding: 0 }}>
        {(all ? places : places.slice(0, SHOWN)).map((p, i) => (
          <View key={p.city_id} style={[{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[3] }, i > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}>
            <CityPhoto city={p.city} country={p.country_code} width={120} code style={{ width: 48, height: 48, borderRadius: radius.sm }} />
            <View style={{ flex: 1 }}>
              <Text style={[kit.p, kit.strong]}>{p.city}</Text>
              <Text style={kit.hint}>{p.members === 1 ? '1 member has a trip here' : `${p.members} members have trips here`}</Text>
            </View>
            {canStart && (
              <Button
                kind="secondary"
                title="Start a group"
                style={{ minHeight: 40 }}
                onPress={() => router.push(`/chats/groups/new?city=${encodeURIComponent(JSON.stringify({ id: p.city_id, name: p.city, country_code: p.country_code }))}` as Href)}
              />
            )}
          </View>
        ))}
      </Card>
      {places.length > SHOWN && <Button kind="link" title={all ? 'Show fewer' : `Show all ${places.length}`} onPress={() => setAll((a) => !a)} />}
    </View>
  )
}
