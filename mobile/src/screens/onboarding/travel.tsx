// Step 2: interests. Once they've joined, the same screen edits their travel style, holiday preferences, food and who
// they travel with. Same checks and saving as the web app's TravelStep.
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { brand } from '@lib/brand'
import { DIETS, HOLIDAY_QUESTIONS, INTERESTS_MIN, INTERESTS_TO_PICK, ROOM_SHARING, STYLE_QUESTIONS, type HolidayPrefs } from '@lib/options'
import { myDiet, saveDiet, saveInterests, saveMore, saveStyleAndPreferences, type Interest } from '@lib/profile'
import { rules } from '@lib/rules'
import { useChecks } from '@lib/useChecks'
import { checkInterests } from '@lib/validation'
import { useStepSubmit, type StepProps } from '@web/routes/onboarding/shared'
import { colors, fonts, space } from '../../theme'
import { ActionBar, Chip, ChipChoice, InterestPicker } from '../../ui/forms'
import { Badge, Card, Field, H2, s as kit } from '../../ui/kit'

type StyleAnswers = Record<(typeof STYLE_QUESTIONS)[number]['key'], string[]>

/** The design's order: money and planning first, then how the days feel (Claude Design, 17 Oct). */
const STEP_STYLE_ORDER = ['budget', 'travel_style', 'pace', 'moving', 'travel_often', 'booking', 'group_size'] as const

export function TravelStep({ userId, data, interests, onDone }: StepProps & { interests: Interest[] }) {
  const p = data.profile
  const editing = !!p.onboarded_at
  const more = data.more
  const [selected, setSelected] = useState<number[]>(data.interestIds)
  const errors = { interests: checkInterests(selected) }
  const { shown, validateAll } = useChecks(errors)
  const [style, setStyle] = useState<StyleAnswers>(() => Object.fromEntries(STYLE_QUESTIONS.map((q) => [q.key, p[q.key] ? [p[q.key]!] : []])) as StyleAnswers)
  const [travellingWith, setTravellingWith] = useState(p.travelling_with ?? '')
  const [room, setRoom] = useState<string[]>(p.room_sharing ? [p.room_sharing] : [])
  const [holiday, setHoliday] = useState<HolidayPrefs>(() => more?.holiday_prefs ?? {})
  const [diet, setDiet] = useState<string[] | null>(null)
  useEffect(() => {
    myDiet(userId).then(setDiet, () => setDiet([]))
  }, [userId])

  const { busy, error, submit } = useStepSubmit(async () => {
    await saveInterests(selected)
    const one = (key: keyof StyleAnswers) => (style[key][0] ?? null) as never
    await saveStyleAndPreferences(
      userId,
      {
        pace: one('pace'),
        budget: one('budget'),
        travel_style: one('travel_style'),
        moving: one('moving'),
        travel_often: one('travel_often'),
        booking: one('booking'),
        group_size: one('group_size'),
        travelling_with: travellingWith.trim() || null,
        room_sharing: (room[0] ?? null) as never,
      },
      data.preferences,
    )
    if (editing && more) await saveMore(userId, { holiday_prefs: holiday })
    if (editing && diet) await saveDiet(userId, diet)
  }, onDone)

  return (
    <View style={{ gap: space[5] }}>
      <View style={{ gap: space[3] }}>
        <H2>Interests</H2>
        <Text style={kit.hint}>
          Pick {INTERESTS_MIN} to {INTERESTS_TO_PICK} you love most, and meet people who love them too.
        </Text>
        <InterestPicker interests={interests} selected={selected} onChange={setSelected} max={INTERESTS_TO_PICK} error={shown('interests')} />
      </View>

      {editing ? (
        <View style={{ gap: space[4] }}>
          <H2>Your travel style</H2>
          {STEP_STYLE_ORDER.map((key) => STYLE_QUESTIONS.find((q) => q.key === key)!).map((q) => (
            <ChipChoice<string> key={q.key} legend={q.label} options={q.options} selected={style[q.key]} onChange={(v) => setStyle((x) => ({ ...x, [q.key]: v }))} />
          ))}
          <ChipChoice<string> legend="Happy to share a twin room?" options={ROOM_SHARING} selected={room} onChange={setRoom} />
        </View>
      ) : (
        <Text style={kit.hint}>That’s all for now. Add your travel style and a few words later, from Me.</Text>
      )}

      {editing && more && (
        <Card style={{ gap: space[4] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <H2>Holiday preferences</H2>
            <Badge text={brand.plusName} gold />
          </View>
          <Text style={kit.hint}>More information about your travel interests helps us improve the quality of your matches. Pick as many as apply in each.</Text>
          {HOLIDAY_QUESTIONS.map((q) => (
            <ChipChoice<string>
              key={q.key}
              legend={q.label}
              options={q.options}
              selected={holiday[q.key] ?? []}
              onChange={(v) => setHoliday((h) => ({ ...h, [q.key]: v.length ? v : undefined }))}
              multiple
            />
          ))}
        </Card>
      )}

      {editing && (
        <Card style={{ gap: space[4] }}>
          <H2>About you</H2>
          <View style={{ gap: space[2] }}>
            <Text style={kit.fieldLabel}>Food (optional)</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
              {DIETS.map((d) => {
                const on = !!diet?.includes(d.value)
                return <Chip key={d.value} label={d.label} on={on} onPress={() => setDiet((list) => (on ? (list ?? []).filter((x) => x !== d.value) : [...(list ?? []), d.value]))} />
              })}
            </View>
          </View>
          <Field
            label="Travelling with someone? (optional)"
            hint="For example, “usually with my sister Jo”. Shown on your card."
            maxLength={rules.profile.travellingWithMax}
            value={travellingWith}
            onChangeText={setTravellingWith}
          />
        </Card>
      )}

      <ActionBar
        title={editing ? 'Save' : 'Finish'}
        busy={busy}
        error={error}
        onPress={() => {
          if (validateAll()) void submit()
        }}
        note={
          <Text style={[kit.hint, { textAlign: 'center' }]}>
            <Text style={{ fontFamily: fonts.bold, color: colors.ink }}>{selected.length}</Text> picked · {INTERESTS_MIN} to {INTERESTS_TO_PICK}
          </Text>
        }
      />
    </View>
  )
}
