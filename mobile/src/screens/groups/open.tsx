// Travel groups anyone who fits can join (as the web app's OpenGroups). On a trip page, only groups going there.
import { router, type Href } from 'expo-router'
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { shortDates } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { afterJoining, joinOpenGroup, openGroups, type OpenGroup } from '@lib/groups'
import { colors, radius, space } from '../../theme'
import { CityPhoto } from '../../ui/cityphoto'
import { Badge, Button, Card, Label, Notice, P, s as kit } from '../../ui/kit'
import { href } from '../../ui/links'

export function OpenGroups({ cityId, title = 'Groups you can join' }: { cityId?: number; title?: string }) {
  const [groups, setGroups] = useState<OpenGroup[] | null>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    openGroups(cityId).then(setGroups, () => setGroups([]))
  }, [cityId])

  async function join(g: OpenGroup) {
    setBusy(g.id)
    setError(null)
    try {
      await joinOpenGroup(g.id)
      const to = await afterJoining(g.id)
      const note = `You’ve joined ${g.name}. ${g.city} ${shortDates(g.start_date, g.end_date)} is now in your trips.`
      router.push(`${href(to)}?joined=${encodeURIComponent(note)}` as Href)
    } catch (e) {
      setError(messageOf(e))
      setBusy(null)
    }
  }

  if (!groups?.length) return null
  return (
    <View style={{ gap: space[3] }}>
      <Label>{title}</Label>
      <P muted>Open to members like you. Join and you’re in the group chat straight away.</P>
      <Notice text={error} />
      {groups.map((g) => {
        const tags = [
          g.women_only ? 'Women only' : null,
          g.age_min && g.age_max ? `Ages ${g.age_min}–${g.age_max}` : g.age_min ? `Ages ${g.age_min}+` : g.age_max ? `Ages up to ${g.age_max}` : null,
          g.going_when_you_are ? 'Going when you are' : null,
        ].filter((t): t is string => !!t)
        return (
          <Card key={g.id} style={{ gap: space[3] }}>
            <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
              <CityPhoto city={g.city} country={g.country_code} width={120} code style={{ width: 60, height: 60, borderRadius: radius.md }} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[kit.p, kit.strong]}>{g.name}</Text>
                <Text style={kit.hint}>
                  {shortDates(g.start_date, g.end_date)} · {g.members} of {g.max_people} places
                </Text>
                <Text style={kit.hint}>Started by {g.owner_name}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
                {tags.map((t) => (
                  <Badge key={t} text={t} />
                ))}
              </View>
              <Button
                kind="secondary"
                title={busy === g.id ? 'Joining…' : 'Join'}
                disabled={busy === g.id}
                accessibilityLabel={`Join ${g.name}`}
                onPress={() => void join(g)}
                style={{ minHeight: 40, borderColor: colors.accent }}
              />
            </View>
          </Card>
        )
      })}
    </View>
  )
}
