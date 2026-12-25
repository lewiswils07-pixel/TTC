// The shared plan board for one chat: add ideas, vote, tick them off (as the web app's /messages/:id/plan).
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { Check, ChevronRight } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import { addIdea, checkIdea, dayLabel, deleteIdea, editIdea, MAX_IDEA, planBoard, setDone, toggleVote, type Idea } from '@lib/board'
import { myConversations, type Conversation } from '@lib/chat'
import { daysBetween } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { groupPeople, isTripGroup, myGroups, type GroupPerson } from '@lib/groups'
import { useChecks } from '@lib/useChecks'
import { PICKS, picksFor } from '@web/data/picks'
import { CityPicks, dayOptions, IdeaEditor } from '../../../../screens/trips/planner'
import { colors, fonts, radius, space } from '../../../../theme'
import { chooseFrom, SelectField } from '../../../../ui/forms'
import { Avatar, Button, Card, Empty, Field, H1, H2, Loading, Notice, P, Page, s as kit, tap } from '../../../../ui/kit'

type Trip = { start: string; days: number } | null

export default function PlanBoard() {
  const conversationId = Number(useLocalSearchParams<{ id: string }>().id)
  const [chat, setChat] = useState<Conversation | null | undefined>(undefined)
  const [trip, setTrip] = useState<Trip>(null)
  const [guide, setGuide] = useState<number | ''>('')
  const [groupCity, setGroupCity] = useState<string | number | null>(null)
  const [members, setMembers] = useState<GroupPerson[]>([])
  const [editing, setEditing] = useState<number | null>(null)
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const reload = useCallback(() => planBoard(conversationId).then(setIdeas), [conversationId])

  useEffect(() => {
    Promise.all([myConversations(), planBoard(conversationId)]).then(
      async ([all, list]) => {
        const found = all?.find((c) => c.id === conversationId) ?? null
        if (found?.kind === 'group') {
          const g = (await myGroups())?.find((x) => x.id === found.group_id)
          void groupPeople(found.group_id!).then(
            (p) => setMembers(p.filter((x) => x.status === 'joined')),
            () => undefined,
          )
          if (g && isTripGroup(g)) {
            setTrip({ start: g.start_date, days: daysBetween(g.start_date, g.end_date) + 1 })
            setGroupCity(g.city_id ?? g.city)
          }
        }
        setChat(found)
        setIdeas(list)
      },
      (e) => setError(messageOf(e)),
    )
  }, [conversationId])

  async function act(id: number, action: () => Promise<void>, optimistic?: (i: Idea) => Idea) {
    setBusy(id)
    setError(null)
    if (optimistic) setIdeas((list) => list.map((i) => (i.id === id ? optimistic(i) : i)))
    try {
      await action()
    } catch (e) {
      setError(messageOf(e))
    } finally {
      await reload().catch(() => undefined)
      setBusy(null)
    }
  }

  if (chat === undefined && !error) return <Loading label="Loading the plan board…" />
  if (!chat) return <Empty title="Plan board not found" text={error ?? 'This chat may have ended.'} />

  const todo = ideas.filter((i) => !i.done)
  const done = ideas.filter((i) => i.done)
  const who = chat.kind === 'group' ? chat.display_name : `You and ${chat.display_name}`

  const card = (idea: Idea) => (
    <Card key={idea.id} style={[{ gap: space[2] }, idea.done && { opacity: 0.75 }]}>
      {editing === idea.id ? (
        <IdeaEditor
          item={idea}
          days={Math.min(trip?.days ?? 14, 91)}
          start={trip?.start ?? null}
          canEditTitle={idea.mine}
          onCancel={() => setEditing(null)}
          onSave={(title, day) => {
            setEditing(null)
            void act(
              idea.id,
              () => editIdea(idea.id, title, day),
              (i) => ({ ...i, title, day }),
            )
          }}
        />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: idea.done, disabled: !chat.can_message }}
            accessibilityLabel={idea.done ? `Done: ${idea.title}` : `Mark ${idea.title} done`}
            disabled={!chat.can_message || busy === idea.id}
            hitSlop={8}
            onPress={() => {
              tap()
              const on = !idea.done
              void act(
                idea.id,
                () => setDone(idea.id, on),
                (i) => ({ ...i, done: on }),
              )
            }}
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              borderWidth: 2,
              borderColor: idea.done ? colors.accent : colors.line,
              backgroundColor: idea.done ? colors.accent : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {idea.done && <Check size={16} color={colors.onAccent} strokeWidth={3} />}
          </Pressable>
          <Text style={[kit.p, kit.strong, { flex: 1 }, idea.done && { textDecorationLine: 'line-through', color: colors.muted }]}>{idea.title}</Text>
        </View>
      )}
      <Text style={kit.hint}>
        {idea.day ? dayLabel(idea.day, trip?.start) : 'Any day'}
        {idea.added_by && ` · added by ${idea.mine ? 'you' : idea.added_by}`}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space[3] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: idea.i_voted }}
          accessibilityLabel={`Vote for ${idea.title}. ${idea.votes} ${idea.votes === 1 ? 'vote' : 'votes'}.`}
          disabled={!chat.can_message || busy === idea.id}
          onPress={() => {
            tap()
            void act(
              idea.id,
              () => toggleVote(idea.id),
              (i) => ({ ...i, i_voted: !i.i_voted, votes: i.votes + (i.i_voted ? -1 : 1) }),
            )
          }}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: radius.pill,
            borderWidth: 1.5,
            borderColor: idea.i_voted ? colors.accent : colors.line,
            backgroundColor: idea.i_voted ? colors.accentTint : colors.card,
          }}
        >
          <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ink }}>👍 {idea.votes}</Text>
        </Pressable>
        {idea.source_url && <Button kind="link" title="Open link" onPress={() => void WebBrowser.openBrowserAsync(idea.source_url!)} />}
        {chat.can_message && editing !== idea.id && <Button kind="link" title="Edit" onPress={() => setEditing(idea.id)} />}
        {idea.mine && chat.can_message && (
          <Button
            kind="link"
            title="Remove"
            disabled={busy === idea.id}
            onPress={() =>
              Alert.alert(`Remove “${idea.title}” from the plan?`, undefined, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => void act(idea.id, () => deleteIdea(idea.id)) },
              ])
            }
          />
        )}
      </View>
    </Card>
  )

  return (
    <>
      <Stack.Screen options={{ title: 'Plan board' }} />
      <Page>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 }}>{who}</Text>
        <H1>Plan board</H1>
        <P muted>Add ideas for things to do, vote for your favourites and tick them off as you go.</P>
        {chat.kind === 'group' && members.length > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Who’s in ${chat.display_name}`} onPress={() => router.push(`/chats/groups/${chat.group_id}` as Href)}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
              <View style={{ flexDirection: 'row' }}>
                {members.slice(0, 5).map((p, i) => (
                  <View key={p.profile_id} style={{ marginLeft: i ? -10 : 0, borderRadius: 18, borderWidth: 2, borderColor: colors.card }}>
                    <Avatar name={p.display_name} path={p.photo_path} size={32} rounded={16} />
                  </View>
                ))}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[kit.p, kit.strong]}>Who’s in it</Text>
                <Text style={kit.hint} numberOfLines={1}>
                  {members.map((p) => p.display_name).join(', ')}
                </Text>
              </View>
              <ChevronRight size={20} color={colors.muted} />
            </Card>
          </Pressable>
        )}
        <Notice text={error} />
        {chat.can_message ? (
          <AddIdea conversationId={conversationId} days={trip?.days ?? 14} start={trip?.start} onAdded={() => void reload()} />
        ) : (
          <Notice kind="info" text="This conversation has ended, so the plan can’t be changed. You can still read it." />
        )}
        <H2>To do{todo.length ? ` (${todo.length})` : ''}</H2>
        {todo.length === 0 ? <P muted>No ideas yet. Add the first one above.</P> : todo.map(card)}
        {done.length > 0 && (
          <>
            <H2>Done ({done.length})</H2>
            {done.map(card)}
          </>
        )}
        {chat.can_message && (
          <Ideas
            picks={groupCity ? picksFor(groupCity) : undefined}
            guide={guide}
            onGuide={setGuide}
            added={ideas.map((i) => i.title)}
            onAdd={async (title, url) => {
              setError(null)
              try {
                await addIdea(conversationId, title, null, url)
                await reload()
              } catch (e) {
                setError(messageOf(e))
              }
            }}
          />
        )}
      </Page>
    </>
  )
}

function AddIdea({ conversationId, days, start, onAdded }: { conversationId: number; days: number; start?: string; onAdded: () => void }) {
  const [title, setTitle] = useState('')
  const [day, setDay] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { shown, touch, validateAll, reset } = useChecks({ idea: checkIdea(title) })
  const options = dayOptions(Math.min(days, 91), start ?? null)

  async function submit() {
    if (!validateAll()) return
    setBusy(true)
    setError(null)
    try {
      await addIdea(conversationId, title, day ? Number(day) : null, '')
      onAdded()
      setTitle('')
      setDay('')
      reset()
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card style={{ gap: space[3] }}>
      <H2>Add an idea</H2>
      <Field
        label="What’s the idea?"
        hint={`For example, “Sunset at the Miradouro”. ${MAX_IDEA - title.length} characters left.`}
        maxLength={MAX_IDEA}
        value={title}
        onChangeText={(v) => {
          setTitle(v)
          touch('idea')
        }}
        error={shown('idea')}
      />
      <SelectField label="Which day? (optional)" value={options.find((o) => o.value === day)?.label ?? 'Any day'} placeholder="Any day" onPress={() => chooseFrom('Which day?', options, setDay)} />
      <Notice text={error} />
      <Button title={busy ? 'Adding…' : 'Add to the plan'} busy={busy} onPress={() => void submit()} />
    </Card>
  )
}

/** Hand-picked ideas: the group's city, or a city guide the pair chooses. */
function Ideas({
  picks,
  guide,
  onGuide,
  added,
  onAdd,
}: {
  picks?: ReturnType<typeof picksFor>
  guide: number | ''
  onGuide: (id: number | '') => void
  added: string[]
  onAdd: (title: string, url: string) => Promise<void>
}) {
  if (picks) return <CityPicks picks={picks} added={added} onAdd={onAdd} folded />
  const chosen = guide === '' ? undefined : picksFor(guide)
  const cities = [...PICKS].sort((a, b) => a.city.localeCompare(b.city)).map((c) => ({ value: String(c.cityId), label: c.city }))
  return (
    <View style={{ gap: space[3] }}>
      <H2>Need ideas?</H2>
      <SelectField label="See our picks for a city" value={chosen?.city ?? null} placeholder="Choose a city" onPress={() => chooseFrom('Choose a city', cities, (v) => onGuide(v ? Number(v) : ''))} />
      {chosen && <CityPicks picks={chosen} added={added} onAdd={onAdd} />}
    </View>
  )
}
