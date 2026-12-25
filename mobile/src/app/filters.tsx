// Filters: who you see on Trips. Ages, who you'd like to travel with, distance and travel style are for everyone.
// Holiday preference filters only show for Sodalis+ members on iPhone (no upgrade link, as Apple asks).
// Same choices as the web app's FilterFields (../app/src/components/FilterFields.tsx).
import Slider from '@react-native-community/slider'
import { router, Stack } from 'expo-router'
import { Check } from 'lucide-react-native'
import { useEffect, useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { brand } from '@lib/brand'
import { peek } from '@lib/cache'
import { messageOf } from '@lib/errors'
import { filterErrors, getFilters, interestedInText, saveFilters, type Filters, type PlusFilter } from '@lib/filters'
import { DISTANCE_MILES, HOLIDAY_QUESTIONS, INTERESTED_IN, MAX_PREF_AGE, MIN_AGE, STYLE_QUESTIONS, distanceLabel, distanceStop, milesToKm, type Gender } from '@lib/options'
import { hasPlus } from '@lib/plan'
import type { MyProfile } from '@lib/profile'
import { useSession } from '@lib/session-context'
import { ActionBar, AgeRange, ChipChoice, SwitchRow } from '../ui/forms'
import { Button, Card, Loading, Notice, Page, s as kit } from '../ui/kit'
import { colors, fonts, radius, space } from '../theme'

const ageText = (min: number, max: number) => `${min} to ${max >= MAX_PREF_AGE ? `${MAX_PREF_AGE}+` : max}`

export default function FiltersScreen() {
  const { session } = useSession()
  const userId = session!.user.id
  const [f, setF] = useState<Filters | null>(null)
  const [plus, setPlus] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)

  useEffect(() => {
    Promise.all([getFilters(userId), hasPlus()]).then(
      ([saved, p]) => {
        setF({ ...saved, age_max: Math.min(saved.age_max, MAX_PREF_AGE) })
        setPlus(p)
      },
      (e) => setError(messageOf(e)),
    )
  }, [userId])

  const header = <Stack.Screen options={{ title: 'Filters', headerLeft: () => <Button kind="link" title="Cancel" onPress={() => router.back()} /> }} />
  if (!f)
    return error ? (
      <Page>
        {header}
        <Notice text={error} />
      </Page>
    ) : (
      <Loading label="Loading your filters…" />
    )

  const set = (change: Partial<Filters>) => setF({ ...f, ...change })
  const errors = filterErrors(f)
  const chips = (key: PlusFilter, label: string, options: readonly { value: string; label: string }[]) => (
    <ChipChoice key={key} legend={label} options={options} selected={f[key]} onChange={(chosen) => set({ [key]: chosen })} multiple />
  )

  async function save() {
    setTried(true)
    if (!f || errors.genders || errors.ages) return
    setBusy(true)
    setError(null)
    try {
      // ID checks don’t exist yet.
      await saveFilters(userId, { ...f, verified_only: false })
      router.back()
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <Page>
      {header}
      <Section label="Ages" summary={ageText(f.age_min, f.age_max)}>
        <AgeRange legend="Ages" min={MIN_AGE} max={MAX_PREF_AGE} value={[f.age_min, f.age_max]} onChange={([age_min, age_max]) => set({ age_min, age_max })} />
        {tried && errors.ages && <Text style={kit.fieldError}>{errors.ages}</Text>}
        <SwitchRow title="Show people a little outside this range" value={f.age_flexible} onChange={(age_flexible) => set({ age_flexible })} />
      </Section>
      <Section label="Show me" summary={interestedInText(f.genders)}>
        <InterestedIn value={f.genders} onChange={(genders) => set({ genders })} error={tried ? errors.genders : null} />
      </Section>
      <Section label="Lives within" summary={distanceLabel(f.max_distance_km)}>
        <Distance km={f.max_distance_km} onChange={(max_distance_km) => set({ max_distance_km })} />
        {f.max_distance_km !== null && <SwitchRow title="Show people a bit further away too" value={f.distance_flexible} onChange={(distance_flexible) => set({ distance_flexible })} />}
        <Text style={kit.hint}>Members on your trips are shown wherever they live.</Text>
      </Section>
      <Section label="Travel style">{STYLE_QUESTIONS.map((q) => chips(q.filter, q.label, q.options))}</Section>
      {plus && (
        <Card style={{ gap: space[4], backgroundColor: colors.goldTint }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink }}>Holiday preferences</Text>
            <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: colors.goldInk }}>{brand.plusName}</Text>
          </View>
          {HOLIDAY_QUESTIONS.map((q) => chips(q.filter, q.label, q.options))}
        </Card>
      )}
      <ActionBar title="Save filters" busy={busy} error={error} onPress={save} />
    </Page>
  )
}

function Section({ label, summary, children }: { label: string; summary?: string; children: ReactNode }) {
  return (
    <Card style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space[3] }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink }}>{label}</Text>
        {summary && <Text style={[kit.hint, { flexShrink: 1, textAlign: 'right' }]}>{summary}</Text>}
      </View>
      {children}
    </Card>
  )
}

/** "I’d like to travel with": one row each, plus Everyone. Same rules as the web app's InterestedIn. */
function InterestedIn({ value, onChange, error }: { value: readonly Gender[]; onChange: (next: Gender[]) => void; error: string | null }) {
  const { session } = useSession()
  const isWoman = (session && peek<MyProfile>(`profile:${session.user.id}`))?.profile.gender === 'woman'
  const all = INTERESTED_IN.map((o) => o.value as Gender)
  const everyone = all.every((g) => value.includes(g))
  const rows = [...INTERESTED_IN.map((o) => ({ key: o.value as string, label: o.label, checked: !everyone && value.includes(o.value) })), { key: 'all', label: 'Everyone', checked: everyone }]
  return (
    <View style={{ gap: space[2] }}>
      <Text style={kit.fieldLabel}>I’d like to travel with</Text>
      <Text style={kit.hint}>Select all who you’re open to meeting.</Text>
      <View style={{ borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }}>
        {rows.map((r, i) => (
          <Pressable
            key={r.key}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: r.checked }}
            onPress={() => {
              if (r.key === 'all') return onChange(everyone ? [] : all)
              const g = r.key as Gender
              const base = everyone ? [] : value.filter((v) => v !== g)
              onChange(r.checked ? base : [...base, g])
            }}
            style={({ pressed }) => [kit.row, i < rows.length - 1 && kit.rowLine, pressed && { backgroundColor: colors.paperTint }]}
          >
            <Text style={[kit.rowTitle, { flex: 1 }]}>{r.label}</Text>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                borderWidth: 1.5,
                borderColor: r.checked ? colors.accent : colors.line,
                backgroundColor: r.checked ? colors.accent : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {r.checked && <Check size={16} color="#FFF" strokeWidth={3} />}
            </View>
          </Pressable>
        ))}
      </View>
      {/* Women only works both ways: men don't see a woman who picks only women. */}
      {isWoman && value.length === 1 && value[0] === 'woman' && <Text style={kit.hint}>Women only: you’ll see only women, and only women will see you.</Text>}
      {error && <Text style={kit.fieldError}>{error}</Text>}
    </View>
  )
}

/** How far away people can be: 1 to 150 miles, or any distance with the switch on. */
function Distance({ km, onChange }: { km: number | null; onChange: (km: number | null) => void }) {
  const stop = distanceStop(km)
  const last = DISTANCE_MILES.length - 1
  return (
    <View style={{ gap: space[1] }}>
      <Text style={kit.fieldLabel}>Maximum distance</Text>
      <Text style={[kit.p, kit.strong]}>{distanceLabel(km)}</Text>
      <Slider
        style={{ height: 40 }}
        minimumValue={0}
        maximumValue={last}
        step={1}
        value={stop}
        onValueChange={(i) => onChange(milesToKm(DISTANCE_MILES[i]))}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.line}
        accessibilityLabel="Maximum distance"
        accessibilityValue={{ text: distanceLabel(km) }}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={kit.hint}>1 mile</Text>
        <Text style={kit.hint}>{DISTANCE_MILES[last]} miles</Text>
      </View>
      <SwitchRow title="Show people further away too" value={km === null} onChange={(on) => onChange(on ? null : milesToKm(DISTANCE_MILES[stop]))} />
    </View>
  )
}
