// One group: where and when (for a trip group), the chat, who's in it, inviting, removing and leaving
// (as the web app's /groups/:id).
import { router, Stack, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router'
import { Ellipsis, UserPlus, UsersRound } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import type { City } from '@lib/cities'
import { myConnections, type Connection } from '@lib/connections'
import { addDays, isoDate, tripDates } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { groupPeople, groupSettings, inviteToGroup, isTripGroup, leaveGroup, MAX_GROUP, myGroups, respondToInvite, setGroupTrip, type Group, type GroupPerson, type GroupSettings } from '@lib/groups'
import { ageBand, ageLabel } from '@lib/options'
import { rules } from '@lib/rules'
import { useSession } from '@lib/session-context'
import { checkTripDates, MAX_TRIP_DAYS } from '@lib/validation'
import { DateRangePicker } from '../../../../screens/trips/range'
import { colors, fonts, radius, space } from '../../../../theme'
import { CityPhoto } from '../../../../ui/cityphoto'
import { CityPicker, PeoplePicker } from '../../../../ui/forms'
import { Avatar, Badge, Button, Card, Empty, EmptyNote, H2, Loading, Notice, P, Page, s as kit, tap } from '../../../../ui/kit'
import { onBlocked, safetyMenu } from '../../../../ui/safety'

export default function GroupPage() {
  const params = useLocalSearchParams<{ id: string; done?: string; trip?: string }>()
  const groupId = Number(params.id)
  const { session } = useSession()
  const me = session!.user.id
  const [group, setGroup] = useState<Group | null | undefined>(undefined)
  const [people, setPeople] = useState<GroupPerson[]>([])
  const [settings, setSettings] = useState<GroupSettings | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(params.done ?? null)
  const [busy, setBusy] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [tripOpen, setTripOpen] = useState(params.trip === '1')

  const load = useCallback(
    () =>
      Promise.all([myGroups(), groupPeople(groupId), groupSettings(groupId)]).then(
        ([all, p, s]) => {
          setGroup(all?.find((g) => g.id === groupId) ?? null)
          setPeople(p)
          setSettings(s)
        },
        (e) => setError(messageOf(e)),
      ),
    [groupId],
  )
  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )
  useEffect(
    () =>
      onBlocked((_, message) => {
        setDone(message)
        void load()
      }),
    [load],
  )

  async function act(action: () => Promise<void>, message: string, after?: () => void) {
    setBusy(true)
    setError(null)
    setDone(null)
    try {
      await action()
      if (after) after()
      else {
        setDone(message)
        await load()
      }
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }
  const confirm = (title: string, message: string | undefined, label: string, run: () => void) =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: label, style: 'destructive', onPress: run },
    ])
  const backToGroups = (message: string) => router.dismissTo(`/chats/groups?done=${encodeURIComponent(message)}` as Href)

  if (group === undefined && !error) return <Loading label="Loading the group…" />
  if (!group) return <Empty title="Group not found" text={error ?? 'You may have left it, or the invite was withdrawn.'} />

  const joined = group.my_status === 'joined'
  const trip = isTripGroup(group) ? group : null
  const chat = joined && group.conversation_id ? `/chats/${group.conversation_id}` : null
  const band = ageBand(people.filter((p) => p.status === 'joined').map((p) => p.birth_year))
  const pills = [
    trip && tripDates(trip.start_date, trip.end_date),
    settings?.women_only && 'Women only',
    settings &&
      (settings.age_min || settings.age_max) &&
      (settings.age_min && settings.age_max ? `Ages ${settings.age_min}–${settings.age_max}` : settings.age_min ? `Ages ${settings.age_min}+` : `Ages up to ${settings.age_max}`),
    settings?.open && 'Open to join',
    band,
  ].filter((x): x is string => !!x)

  return (
    <>
      <Stack.Screen options={{ title: group.name }} />
      <Page>
        <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.accent }}>
          {trip ? <CityPhoto city={trip.city} country={trip.country_code} width={720} code style={{ height: 170 }} /> : <View style={{ height: 110 }} />}
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: space[4], gap: space[1], backgroundColor: trip ? 'rgba(36,31,30,0.55)' : 'transparent' }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: '#fff', opacity: 0.85, textTransform: 'uppercase', letterSpacing: 0.6 }}>{trip ? 'Travel group' : 'Group chat'}</Text>
            <Text style={{ fontFamily: fonts.serif, fontSize: 26, color: '#fff' }}>{group.name}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
              {pills.map((p) => (
                <View key={p} style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: '#fff' }}>{p}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
        <Notice text={error} />
        <Notice text={done} kind="success" />

        {group.i_own &&
          joined &&
          (tripOpen ? (
            <GroupTripForm
              group={group}
              onCancel={() => setTripOpen(false)}
              onSaved={(message) => {
                setTripOpen(false)
                void act(async () => undefined, message)
              }}
            />
          ) : (
            <Button kind="secondary" title={trip ? 'Change the trip’s place or dates' : 'Make it a trip group'} onPress={() => setTripOpen(true)} />
          ))}

        {joined && chat ? (
          <Card style={{ gap: space[3] }}>
            <H2>Group chat</H2>
            <P muted>{trip ? 'Plan together, share the plan board and compare dates.' : 'Talk together. You can make it a trip group to plan a trip.'}</P>
            <Button title="Open group chat" onPress={() => router.push(chat as Href)} />
          </Card>
        ) : (
          <Card style={{ gap: space[3] }}>
            <P>
              <Text style={kit.strong}>{group.owner_name}</Text> invited you to join.
            </P>
            <View style={{ flexDirection: 'row', gap: space[3] }}>
              <Button
                kind="secondary"
                flex
                title="No thanks"
                disabled={busy}
                onPress={() =>
                  void act(
                    () => respondToInvite(group.id, false),
                    '',
                    () => backToGroups(`You said no thanks to ${group.name}.`),
                  )
                }
              />
              <Button flex title="Join" disabled={busy} onPress={() => void act(() => respondToInvite(group.id, true), `You’ve joined ${group.name}.`)} />
            </View>
          </Card>
        )}

        <Card style={{ gap: space[3] }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <H2>Members</H2>
            <Text style={kit.hint}>
              {people.filter((p) => p.status === 'joined').length} of {MAX_GROUP}
            </Text>
          </View>
          {people.map((p) => {
            const isMe = p.profile_id === me
            const canView = !isMe && p.status === 'joined' && joined
            return (
              <View key={p.profile_id} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                <Pressable
                  disabled={!canView}
                  accessibilityRole={canView ? 'button' : undefined}
                  accessibilityLabel={canView ? `View ${p.display_name}’s profile` : undefined}
                  onPress={() => router.push(`/member/${p.profile_id}` as Href)}
                >
                  <Avatar name={p.display_name} path={p.photo_path} size={48} />
                </Pressable>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[kit.p, kit.strong, canView && { color: colors.accent }]} onPress={canView ? () => router.push(`/member/${p.profile_id}` as Href) : undefined}>
                    {isMe ? `You (${p.display_name})` : p.display_name}
                    {!isMe && p.birth_year ? `, ${ageLabel(p.birth_year)}` : ''}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
                    {p.role === 'owner' && <Badge text="Organiser" gold />}
                    {p.status === 'invited' && <Text style={kit.hint}>Invited</Text>}
                  </View>
                  {!isMe && group.i_own && (
                    <Button
                      kind="link"
                      title={p.status === 'invited' ? 'Withdraw invite' : 'Remove from group'}
                      disabled={busy}
                      style={{ alignItems: 'flex-start', paddingHorizontal: 0, minHeight: 32 }}
                      onPress={() =>
                        confirm(
                          p.status === 'invited' ? `Withdraw ${p.display_name}’s invite?` : `Remove ${p.display_name} from ${group.name}?`,
                          undefined,
                          p.status === 'invited' ? 'Withdraw invite' : 'Remove',
                          () => void act(() => leaveGroup(group.id, p.profile_id), `${p.display_name} is no longer in the group.`),
                        )
                      }
                    />
                  )}
                </View>
                {!isMe && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Block or report ${p.display_name}`}
                    hitSlop={10}
                    onPress={() => {
                      tap()
                      safetyMenu(p.profile_id, p.display_name)
                    }}
                  >
                    <Ellipsis size={20} color={colors.muted} />
                  </Pressable>
                )}
              </View>
            )
          })}
          {people.length <= 1 && (
            <EmptyNote icon={<UsersRound size={18} color={colors.inkSoft} />}>No one else has joined yet. Say hello in the group chat, so the next person to join sees it.</EmptyNote>
          )}
        </Card>

        {group.i_own && people.length < MAX_GROUP && (
          <InviteMore
            groupId={group.id}
            inGroup={people.map((p) => p.profile_id)}
            room={MAX_GROUP - people.length}
            open={inviting}
            setOpen={setInviting}
            onDone={(m) => void act(async () => undefined, m)}
          />
        )}

        {joined && (
          <Button
            kind="danger"
            title="Leave this group"
            disabled={busy}
            onPress={() =>
              confirm(
                `Leave ${group.name}?`,
                'You won’t see the group chat any more.',
                'Leave group',
                () =>
                  void act(
                    () => leaveGroup(group.id),
                    '',
                    () => backToGroups(`You left ${group.name}.`),
                  ),
              )
            }
          />
        )}
      </Page>
    </>
  )
}

function InviteMore({
  groupId,
  inGroup,
  room,
  open,
  setOpen,
  onDone,
}: {
  groupId: number
  inGroup: string[]
  room: number
  open: boolean
  setOpen: (open: boolean) => void
  onDone: (message: string) => void
}) {
  const [people, setPeople] = useState<Connection[] | null>(null)
  const [chosen, setChosen] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (open && !people)
      myConnections().then(
        (c) => setPeople(c.filter((x) => x.status === 'accepted' && !inGroup.includes(x.profile_id))),
        (e) => setError(messageOf(e)),
      )
  }, [open, people, inGroup])

  if (!open) return <Button kind="secondary" title="Invite people you’re connected with" icon={<UserPlus size={19} color={colors.ink} />} onPress={() => setOpen(true)} />

  async function send() {
    setBusy(true)
    setError(null)
    try {
      await inviteToGroup(groupId, chosen)
      setOpen(false)
      onDone(chosen.length === 1 ? 'Invite sent.' : `${chosen.length} invites sent.`)
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <Card style={{ gap: space[3] }}>
      <H2>Invite more people</H2>
      <P muted>
        There’s room for {room} more. {chosen.length} chosen.
      </P>
      {!people ? (
        <Loading label="Loading your connections…" />
      ) : people.length === 0 ? (
        <P muted>Everyone you’re connected with is already here.</P>
      ) : (
        <PeoplePicker people={people} chosen={chosen} room={room} onChange={setChosen} />
      )}
      <Notice text={error} />
      <View style={{ flexDirection: 'row', gap: space[3] }}>
        <Button kind="secondary" flex title="Cancel" disabled={busy} onPress={() => setOpen(false)} />
        <Button flex title={busy ? 'Sending…' : 'Send invites'} disabled={busy || chosen.length === 0} onPress={() => void send()} />
      </View>
    </Card>
  )
}

/** Turn a general group into a trip group, or change its trip. */
function GroupTripForm({ group, onCancel, onSaved }: { group: Group; onCancel: () => void; onSaved: (message: string) => void }) {
  const [today] = useState(() => isoDate(new Date()))
  const [city, setCity] = useState<City | null>(null)
  const [start, setStart] = useState(group.start_date ?? '')
  const [end, setEnd] = useState(group.end_date ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dates = checkTripDates(start, end, today)
  const problem = !city && !group.city_id ? 'Please choose where the group is going.' : (dates.start ?? dates.end)

  async function save() {
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    try {
      await setGroupTrip(group.id, city?.id ?? group.city_id!, start, end)
      onSaved(isTripGroup(group) ? 'Trip updated.' : 'It’s a trip group now, with a plan board and everyone’s dates.')
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <Card style={{ gap: space[4] }}>
      <H2>{isTripGroup(group) ? 'Change the trip' : 'Make it a trip group'}</H2>
      <P muted>Everyone in the group gets the trip added to their trips, and the chat gets a plan board.</P>
      <CityPicker label="Destination" hint={group.city ? `Now ${group.city}. Pick a new place, or leave it.` : undefined} value={city} onChange={setCity} />
      <DateRangePicker
        start={start}
        end={end}
        min={today}
        max={addDays(today, rules.trips.maxDaysAhead)}
        maxDays={MAX_TRIP_DAYS}
        onChange={(s, e) => {
          setStart(s)
          setEnd(e)
        }}
      />
      <Notice text={error} />
      <View style={{ flexDirection: 'row', gap: space[3] }}>
        <Button kind="secondary" flex title="Cancel" disabled={busy} onPress={onCancel} />
        <Button flex title={busy ? 'Saving…' : 'Save trip'} busy={busy} onPress={() => void save()} />
      </View>
    </Card>
  )
}
