// Your own day-by-day plan for a trip, with our picks to add from (as the web app's TripPlanner and CityPicks).
import * as WebBrowser from 'expo-web-browser'
import { CalendarDays, Check, X } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { checkIdea, dayLabel, MAX_IDEA } from '@lib/board'
import { daysBetween } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { addTripIdea, deleteTripIdea, editTripIdea, tripPlan, updateTripIdea, type PlanItem } from '@lib/tripPlan'
import { mapLink, type CityPicks as Picks, type PickKind } from '@web/data/picks'
import { colors, fonts, radius, space } from '../../theme'
import { chooseFrom, SelectField } from '../../ui/forms'
import { Button, Card, EmptyNote, H2, Loading, Notice, P, s as kit, tap } from '../../ui/kit'

const open = (url: string) => void WebBrowser.openBrowserAsync(url, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET })

/** The days of a trip as choices, with "Any day" first. */
export function dayOptions(days: number, start: string | null) {
  return [{ value: '', label: 'Any day' }, ...Array.from({ length: days }, (_, i) => ({ value: String(i + 1), label: dayLabel(i + 1, start) }))]
}

export function TripPlanner({ tripId, start, end, picks }: { tripId: number; start: string; end: string; picks?: Picks }) {
  const days = Math.min(daysBetween(start, end) + 1, 91)
  const [items, setItems] = useState<PlanItem[] | null>(null)
  const [title, setTitle] = useState('')
  const [day, setDay] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [removed, setRemoved] = useState<PlanItem | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const reload = useCallback(() => tripPlan(tripId).then(setItems), [tripId])

  useEffect(() => {
    if (!removed) return
    const t = setTimeout(() => setRemoved(null), 8000)
    return () => clearTimeout(t)
  }, [removed])
  useEffect(() => {
    reload().catch((e) => setError(messageOf(e)))
  }, [reload])

  async function run(action: () => Promise<void>) {
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(messageOf(e))
    } finally {
      await reload().catch(() => undefined)
    }
  }
  async function add() {
    setTried(true)
    if (checkIdea(title)) return
    setBusy(true)
    const t = title.trim()
    await run(() => addTripIdea(tripId, t, day ? Number(day) : null, null))
    setTitle('')
    setTried(false)
    setBusy(false)
  }

  if (!items) return error ? <Notice text={error} /> : <Loading label="Loading your plan…" />
  const byDay = new Map<number | null, PlanItem[]>()
  for (const i of items) byDay.set(i.day, [...(byDay.get(i.day) ?? []), i])
  const groups = [...byDay.entries()].sort(([a], [b]) => (a ?? 999) - (b ?? 999))
  const ideaError = tried ? checkIdea(title) : null
  const done = items.filter((i) => i.done).length
  const options = dayOptions(days, start)

  return (
    <View style={{ gap: space[4] }}>
      {removed && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.ink,
            borderRadius: radius.md,
            paddingHorizontal: space[4],
            paddingVertical: space[2],
          }}
        >
          <Text style={{ color: '#fff', fontFamily: fonts.medium, flex: 1 }}>{removed.title} removed.</Text>
          <Button
            kind="link"
            title="Undo"
            onPress={() => {
              const item = removed
              setRemoved(null)
              void run(() => addTripIdea(tripId, item.title, item.day, item.source_url))
            }}
          />
        </View>
      )}
      <Card style={{ gap: space[3] }}>
        <Text style={kit.fieldLabel}>Add something to do</Text>
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <TextInput
            style={[kit.input, { flex: 1 }, !!ideaError && { borderColor: colors.danger }]}
            maxLength={MAX_IDEA}
            placeholder="e.g. Sunset walk"
            placeholderTextColor={colors.muted}
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={() => void add()}
            returnKeyType="done"
            accessibilityLabel="Add something to do"
          />
          <Button title={busy ? 'Adding…' : 'Add'} busy={busy} onPress={() => void add()} />
        </View>
        {!!ideaError && <Text style={kit.fieldError}>{ideaError}</Text>}
        <SelectField label="Day" value={options.find((o) => o.value === day)?.label ?? 'Any day'} placeholder="Any day" onPress={() => chooseFrom('Day', options, setDay)} />
      </Card>
      <Notice text={error} />
      {items.length === 0 ? (
        <EmptyNote icon={<CalendarDays size={18} color={colors.inkSoft} />}>Nothing planned yet. Add your own ideas above{picks ? ', or pick from ours below' : ''}.</EmptyNote>
      ) : (
        <>
          <Text style={[kit.hint, { fontFamily: fonts.semibold }]}>
            {done} of {items.length} done
          </Text>
          {groups.map(([d, list]) => (
            <View key={d ?? 'any'} style={{ gap: space[2] }}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.muted }}>{d ? dayLabel(d, start) : 'Any day'}</Text>
              <Card style={{ padding: 0 }}>
                {list.map((item, n) =>
                  editing === item.id ? (
                    <View key={item.id} style={{ padding: space[3] }}>
                      <IdeaEditor
                        item={item}
                        days={days}
                        start={start}
                        onCancel={() => setEditing(null)}
                        onSave={async (t, nd) => {
                          setEditing(null)
                          setItems((all) => all && all.map((x) => (x.id === item.id ? { ...x, title: t, day: nd } : x)))
                          await run(() => editTripIdea(item.id, t, nd))
                        }}
                      />
                    </View>
                  ) : (
                    <View
                      key={item.id}
                      style={[
                        { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[3], paddingVertical: space[2], minHeight: 52 },
                        n > 0 && { borderTopWidth: 1, borderTopColor: colors.line },
                      ]}
                    >
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: item.done }}
                        accessibilityLabel={item.done ? `Done: ${item.title}` : `Mark ${item.title} done`}
                        hitSlop={8}
                        onPress={() => {
                          tap()
                          const on = !item.done
                          setItems((all) => all && all.map((x) => (x.id === item.id ? { ...x, done: on } : x)))
                          void run(() => updateTripIdea(item, { done: on }))
                        }}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 7,
                          borderWidth: 2,
                          borderColor: item.done ? colors.accent : colors.line,
                          backgroundColor: item.done ? colors.accent : 'transparent',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {item.done && <Check size={16} color={colors.onAccent} strokeWidth={3} />}
                      </Pressable>
                      <Text style={[kit.p, { flex: 1 }, item.done && { color: colors.muted, textDecorationLine: 'line-through' }]}>{item.title}</Text>
                      {item.source_url && <Button kind="link" title="Open" onPress={() => open(item.source_url!)} />}
                      <Button kind="link" title="Edit" onPress={() => setEditing(item.id)} />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${item.title}`}
                        hitSlop={8}
                        onPress={() => {
                          setItems((all) => all && all.filter((x) => x.id !== item.id))
                          setRemoved(item)
                          void run(() => deleteTripIdea(item.id))
                        }}
                      >
                        <X size={18} color={colors.muted} />
                      </Pressable>
                    </View>
                  ),
                )}
              </Card>
            </View>
          ))}
        </>
      )}
      {picks && <CityPicks picks={picks} added={items.map((i) => i.title)} onAdd={(t, url) => run(() => addTripIdea(tripId, t, null, url))} />}
    </View>
  )
}

/** Change an idea's words and day, in place. */
export function IdeaEditor({
  item,
  days,
  start,
  onSave,
  onCancel,
  canEditTitle = true,
}: {
  item: { id: number; title: string; day: number | null }
  days: number
  start: string | null
  onSave: (title: string, day: number | null) => void
  onCancel: () => void
  canEditTitle?: boolean
}) {
  const [title, setTitle] = useState(item.title)
  const [day, setDay] = useState(item.day ? String(item.day) : '')
  const error = checkIdea(title)
  const options = dayOptions(days, start)
  return (
    <View style={{ gap: space[3] }}>
      {canEditTitle && (
        <>
          <TextInput style={[kit.input, !!error && { borderColor: colors.danger }]} maxLength={MAX_IDEA} value={title} autoFocus onChangeText={setTitle} accessibilityLabel="Idea" />
          {!!error && <Text style={kit.fieldError}>{error}</Text>}
        </>
      )}
      <SelectField label="Day" value={options.find((o) => o.value === day)?.label ?? 'Any day'} placeholder="Any day" onPress={() => chooseFrom('Day', options, setDay)} />
      <View style={{ flexDirection: 'row', gap: space[3] }}>
        <Button kind="secondary" flex title="Cancel" onPress={onCancel} />
        <Button flex title="Save" onPress={() => !error && onSave(title.trim(), day ? Number(day) : null)} />
      </View>
    </View>
  )
}

const KIND: Record<PickKind, string> = { sight: 'Sight', museum: 'Museum', food: 'Food and drink', outdoors: 'Outdoors', experience: 'Experience' }

/** Our hand-picked things to do in a city, with links and an optional "Add to the plan". */
export function CityPicks({ picks, onAdd, added = [], folded = false }: { picks: Picks; onAdd?: (title: string, url: string) => Promise<void>; added?: string[]; folded?: boolean }) {
  const [shown, setShown] = useState(!folded)
  const [busy, setBusy] = useState<string | null>(null)
  const onPlan = new Set(added.map((t) => t.trim().toLowerCase()))
  return (
    <View style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <H2 style={{ flex: 1 }}>Things to do in {picks.city}</H2>
        {folded && <Button kind="link" title={shown ? 'Hide' : `Show ${picks.picks.length} ideas`} onPress={() => setShown(!shown)} />}
      </View>
      {shown && (
        <>
          <P muted>{picks.intro}</P>
          {picks.picks.map((pick) => {
            const isAdded = onPlan.has(pick.title.toLowerCase())
            return (
              <Card key={pick.title} style={{ gap: space[2] }}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: colors.goldInk, textTransform: 'uppercase', letterSpacing: 0.5 }}>{KIND[pick.kind]}</Text>
                <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }}>{pick.title}</Text>
                <P>{pick.text}</P>
                {pick.tip && <P muted>Tip: {pick.tip}</P>}
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space[3] }}>
                  {onAdd &&
                    (isAdded ? (
                      <Text style={[kit.hint, { color: colors.success, fontFamily: fonts.semibold }]}>✓ On the plan</Text>
                    ) : (
                      <Button
                        kind="secondary"
                        title={busy === pick.title ? 'Adding…' : 'Add to the plan'}
                        disabled={busy !== null}
                        style={{ minHeight: 40 }}
                        onPress={async () => {
                          setBusy(pick.title)
                          try {
                            await onAdd(pick.title, pick.url)
                          } finally {
                            setBusy(null)
                          }
                        }}
                      />
                    ))}
                  <Button kind="link" title="More about it" onPress={() => open(pick.url)} />
                  <Button kind="link" title="Map" onPress={() => open(mapLink(pick, picks.city))} />
                </View>
              </Card>
            )
          })}
        </>
      )}
    </View>
  )
}
