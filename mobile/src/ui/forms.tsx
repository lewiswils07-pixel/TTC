// Form pieces shared by sign-up, profile, trips, groups and filters: chips, the interest picker,
// the place search and the card question chooser. Same behaviour as the web app's versions.
import DateTimePicker from '@react-native-community/datetimepicker'
import Slider from '@react-native-community/slider'
import { Check, Plus, Search, X } from 'lucide-react-native'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ActionSheetIOS, ActivityIndicator, Pressable, Switch, Text, TextInput, View, type TextInputProps } from 'react-native'
import { CARD_QUESTIONS, questionText } from '@lib/card'
import { pickerLabel, searchCities, type City } from '@lib/cities'
import { messageOf } from '@lib/errors'
import { fold, matchesInterest } from '@lib/interests'
import { fillColumns, type Option } from '@lib/options'
import type { Interest } from '@lib/profile'
import { colors, fonts, radius, space } from '../theme'
import { Avatar, Button, Notice, s as kit, tap } from './kit'

export function Chip({ label, on, onPress, locked, icon, fill }: { label: string; on: boolean; onPress: () => void; locked?: boolean; icon?: 'plus' | 'none'; fill?: boolean }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on, disabled: locked }}
      onPress={() => {
        tap()
        onPress()
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        minHeight: 40,
        paddingHorizontal: fill ? 8 : 14,
        paddingVertical: fill ? 6 : 0,
        borderRadius: radius.pill,
        borderWidth: 1.5,
        borderColor: on ? colors.accent : colors.line,
        backgroundColor: on ? colors.accentTint : colors.card,
        opacity: locked && !on ? 0.45 : 1,
      }}
    >
      {icon === 'plus' && (on ? <Check size={15} color={colors.accent} /> : <Plus size={15} color={colors.muted} />)}
      <Text style={{ fontFamily: on ? fonts.semibold : fonts.medium, fontSize: fill ? 14 : 15, color: on ? colors.accentDeep : colors.ink, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  )
}

/** A question with chip answers. One answer by default; tapping the chosen one again clears it. */
export function ChipChoice<T extends string>({
  legend,
  hint,
  options,
  selected,
  onChange,
  multiple = false,
  fill = false,
}: {
  legend: string
  hint?: string
  options: readonly Option<T>[]
  selected: readonly T[]
  onChange: (next: T[]) => void
  multiple?: boolean
  /** Even chips that fill the row, a few to a row, for filters (as the web app's ChipChoice fill). */
  fill?: boolean
}) {
  const cols = fillColumns(options.length)
  return (
    <View style={{ gap: space[2] }} accessibilityRole="radiogroup" accessibilityLabel={legend}>
      <Text style={kit.fieldLabel}>{legend}</Text>
      {hint && <Text style={kit.hint}>{hint}</Text>}
      <View style={fill ? { flexDirection: 'row', flexWrap: 'wrap', margin: -4 } : { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {options.map((o) => {
          const on = selected.includes(o.value)
          const chip = <Chip key={o.value} label={o.label} on={on} fill={fill} onPress={() => onChange(on ? selected.filter((v) => v !== o.value) : multiple ? [...selected, o.value] : [o.value])} />
          return fill ? (
            <View key={o.value} style={{ width: `${100 / cols}%`, padding: 4 }}>
              {chip}
            </View>
          ) : (
            chip
          )
        })}
      </View>
    </View>
  )
}

/** Interests shown in each group before “Show more”. */
const SHOWN = 8

/** Interests grouped by category with “Show more”, and a search box. */
export function InterestPicker({ interests, selected, onChange, max, error }: { interests: Interest[]; selected: number[]; onChange: (next: number[]) => void; max: number; error?: string | null }) {
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [nudge, setNudge] = useState(false)
  const q = fold(query.trim())
  const visible = q ? interests.filter((i) => matchesInterest(i, q)) : interests
  const types = useMemo(() => {
    const groups = new Map<string, Interest[]>()
    for (const i of interests) groups.set(i.category_label ?? 'More', [...(groups.get(i.category_label ?? 'More') ?? []), i])
    return [...groups.entries()]
  }, [interests])
  useEffect(() => {
    if (!nudge) return
    const t = setTimeout(() => setNudge(false), 3500)
    return () => clearTimeout(t)
  }, [nudge])
  const atMax = selected.length >= max
  const toggle = (id: number) => {
    if (selected.includes(id)) return onChange(selected.filter((v) => v !== id))
    if (atMax) return setNudge(true)
    onChange([...selected, id])
  }
  const chip = (i: Interest) => <Chip key={i.id} label={i.label} icon="plus" on={selected.includes(i.id)} locked={atMax} onPress={() => toggle(i.id)} />
  return (
    <View style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], ...inputBox }}>
        <Search size={18} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search, for example history or walking"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Search interests"
          autoCorrect={false}
          clearButtonMode="while-editing"
          style={{ flex: 1, fontFamily: fonts.body, fontSize: 17, color: colors.ink, minHeight: 48 }}
        />
      </View>
      <Text style={[kit.hint, atMax && { color: colors.accent, fontFamily: fonts.semibold }]} accessibilityLiveRegion="polite">
        You’ve picked {selected.length} of up to {max}
      </Text>
      {!!error && <Text style={kit.fieldError}>{error}</Text>}
      {nudge && <Text style={[kit.fieldError, { color: colors.accent }]}>You’ve already picked {max}. Remove one of your picks to choose this one.</Text>}
      {visible.length === 0 ? (
        <Text style={kit.hint}>No interests match “{query}”.</Text>
      ) : q ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>{visible.map(chip)}</View>
      ) : (
        types.map(([type, list]) => {
          const open = expanded.has(type)
          const shown = open ? list : list.filter((i, n) => n < SHOWN || selected.includes(i.id))
          return (
            <View key={type} style={{ gap: space[2] }}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.muted }}>{type}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>{shown.map(chip)}</View>
              {list.length > SHOWN && (
                <Pressable accessibilityRole="button" onPress={() => setExpanded((e) => (open ? new Set([...e].filter((t) => t !== type)) : new Set([...e, type])))}>
                  <Text style={kit.linkText}>{open ? 'Show less' : `Show ${list.length - shown.length} more`}</Text>
                </Pressable>
              )}
            </View>
          )
        })
      )}
    </View>
  )
}

const inputBox = { minHeight: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, paddingHorizontal: space[4] } as const

/** Search for a town, city (or country, with searchPlaces) and pick one from the list. */
export function CityPicker({
  label,
  hint,
  value,
  onChange,
  search = searchCities,
  error,
  placeholder = 'Start typing a town or city',
}: {
  label: string
  hint?: string
  value: City | null
  onChange: (city: City | null) => void
  search?: (q: string) => Promise<City[]>
  error?: string | null
  placeholder?: string
}) {
  const [text, setText] = useState(value ? pickerLabel(value) : '')
  const [results, setResults] = useState<City[]>([])
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    setText(value ? pickerLabel(value) : '')
  }, [value])
  useEffect(() => {
    if (!open || text.trim().length < 2) return setResults([])
    setBusy(true)
    const timer = setTimeout(() => {
      search(text).then(
        (r) => {
          setResults(r.slice(0, 8))
          setFailed(null)
          setBusy(false)
        },
        (e) => {
          setFailed(messageOf(e))
          setBusy(false)
        },
      )
    }, 250)
    return () => clearTimeout(timer)
  }, [text, open, search])
  return (
    <View style={{ gap: space[2] }}>
      <Text style={kit.fieldLabel}>{label}</Text>
      {hint && <Text style={kit.hint}>{hint}</Text>}
      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space[2] }, inputBox, !!error && { borderColor: colors.danger }]}>
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t)
            setOpen(true)
            if (value) onChange(null)
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel={label}
          autoCorrect={false}
          style={{ flex: 1, fontFamily: fonts.body, fontSize: 17, color: colors.ink, minHeight: 50 }}
        />
        {busy && <ActivityIndicator color={colors.muted} />}
        {!!text && !busy && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear"
            hitSlop={10}
            onPress={() => {
              setText('')
              onChange(null)
            }}
          >
            <X size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {open && results.length > 0 && (
        <View style={{ borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, overflow: 'hidden' }}>
          {results.map((c, i) => (
            <Pressable
              key={`${c.kind ?? 'city'}-${c.id}`}
              accessibilityRole="button"
              onPress={() => {
                tap()
                setOpen(false)
                setResults([])
                onChange(c)
              }}
              style={({ pressed }) => [
                { paddingVertical: 12, paddingHorizontal: space[4] },
                i > 0 && { borderTopWidth: 1, borderTopColor: colors.line },
                pressed && { backgroundColor: colors.paperTint },
              ]}
            >
              <Text style={kit.p}>{pickerLabel(c)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {open && !busy && text.trim().length >= 2 && results.length === 0 && !value && !failed && (
        <Text style={kit.hint}>No places match “{text.trim()}”. Check the spelling, or try a nearby town.</Text>
      )}
      {!!(error || failed) && <Text style={kit.fieldError}>{error || failed}</Text>}
    </View>
  )
}

/** The card question chooser, as an iPhone action sheet per group. Used ones can't be picked twice. */
export function chooseQuestion(taken: Set<string>, canClear: boolean, onPick: (key: string) => void): void {
  const groups = CARD_QUESTIONS.map((g) => g.group)
  ActionSheetIOS.showActionSheetWithOptions(
    {
      title: 'Choose a question',
      options: [...groups, ...(canClear ? ['No question'] : []), 'Cancel'],
      cancelButtonIndex: groups.length + (canClear ? 1 : 0),
      destructiveButtonIndex: canClear ? groups.length : undefined,
    },
    (g) => {
      if (canClear && g === groups.length) return onPick('')
      const group = CARD_QUESTIONS[g]
      if (!group) return
      const free = group.questions.filter((q) => !taken.has(q.key))
      ActionSheetIOS.showActionSheetWithOptions({ title: group.group, options: [...free.map((q) => q.text), 'Cancel'], cancelButtonIndex: free.length }, (i) => {
        if (free[i]) onPick(free[i].key)
      })
    },
  )
}

export { questionText }

/** A box for a few lines of text, with a count under it. */
export function TextArea({
  label,
  hint,
  error,
  value,
  maxLength,
  count = true,
  ...input
}: TextInputProps & { label: string; hint?: string; error?: string | null; value: string; maxLength: number; count?: boolean }) {
  return (
    <View style={kit.field}>
      <Text style={kit.fieldLabel}>{label}</Text>
      {hint && <Text style={kit.hint}>{hint}</Text>}
      <TextInput
        multiline
        value={value}
        maxLength={maxLength}
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        style={[kit.input, { minHeight: 110, paddingTop: 14, paddingBottom: 14, textAlignVertical: 'top' }, !!error && { borderColor: colors.danger }]}
        {...input}
      />
      {count && (
        <Text style={[kit.hint, { textAlign: 'right' }]}>
          {value.length} / {maxLength}
        </Text>
      )}
      {!!error && <Text style={kit.fieldError}>{error}</Text>}
    </View>
  )
}

/** The main button at the end of a form, with any save error above it. */
export function ActionBar({
  title = 'Continue',
  busy,
  error,
  onPress,
  note,
  children,
}: {
  title?: string
  busy?: boolean
  error?: string | null
  onPress: () => void
  note?: ReactNode
  children?: ReactNode
}) {
  return (
    <View style={{ gap: space[3], marginTop: space[2] }}>
      <Notice text={error} />
      {note}
      <Button title={busy ? 'Saving…' : title} busy={busy} onPress={onPress} />
      {children}
    </View>
  )
}

/** One choice from a short list, as full-width rows with a round tick. */
export function RadioList<T extends string>({
  legend,
  hint,
  options,
  value,
  onChange,
  error,
}: {
  legend: string
  hint?: string
  options: readonly Option<T>[]
  value: T | null
  onChange: (v: T) => void
  error?: string | null
}) {
  return (
    <View style={{ gap: space[2] }} accessibilityRole="radiogroup" accessibilityLabel={legend}>
      <Text style={kit.fieldLabel}>{legend}</Text>
      {hint && <Text style={kit.hint}>{hint}</Text>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {options.map((o) => {
          const on = value === o.value
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => {
                tap()
                onChange(o.value)
              }}
              style={{
                flexGrow: 1,
                flexBasis: '45%',
                flexDirection: 'row',
                alignItems: 'center',
                gap: space[2],
                minHeight: 50,
                paddingHorizontal: space[3],
                borderRadius: radius.md,
                borderWidth: 1.5,
                borderColor: on ? colors.accent : error ? colors.danger : colors.line,
                backgroundColor: on ? colors.accentTint : colors.card,
              }}
            >
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? colors.accent : colors.muted, alignItems: 'center', justifyContent: 'center' }}>
                {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} />}
              </View>
              <Text style={{ flex: 1, fontFamily: on ? fonts.semibold : fonts.medium, fontSize: 16, color: colors.ink }}>{o.label}</Text>
            </Pressable>
          )
        })}
      </View>
      {!!error && <Text style={kit.fieldError}>{error}</Text>}
    </View>
  )
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const fromIso = (v: string) => new Date(Number(v.slice(0, 4)), Number(v.slice(5, 7)) - 1, Number(v.slice(8, 10)))

/** A date (YYYY-MM-DD) chosen with the iPhone's own date wheel, which opens under the field when tapped. */
export function DateField({
  label,
  hint,
  value,
  onChange,
  error,
  min,
  max,
  start,
  placeholder = 'Choose a date',
}: {
  label: string
  hint?: string
  value: string
  onChange: (v: string) => void
  error?: string | null
  min?: string
  max?: string
  start?: string
  placeholder?: string
}) {
  const [open, setOpen] = useState(false)
  const shown = value ? fromIso(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : placeholder
  return (
    <View style={kit.field}>
      <Text style={kit.fieldLabel}>{label}</Text>
      {hint && <Text style={kit.hint}>{hint}</Text>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown}`}
        onPress={() => {
          tap()
          if (!open && !value) onChange(start ?? max ?? iso(new Date()))
          setOpen(!open)
        }}
        style={[kit.input, { justifyContent: 'center' }, !!error && { borderColor: colors.danger }, open && { borderColor: colors.accent }]}
      >
        <Text style={{ fontFamily: fonts.body, fontSize: 17, color: value ? colors.ink : colors.muted }}>{shown}</Text>
      </Pressable>
      {open && (
        <View style={{ alignItems: 'center' }}>
          <DateTimePicker
            mode="date"
            display="spinner"
            locale="en-GB"
            value={value ? fromIso(value) : fromIso(start ?? max ?? iso(new Date()))}
            minimumDate={min ? fromIso(min) : undefined}
            maximumDate={max ? fromIso(max) : undefined}
            themeVariant="light"
            onChange={(_, d) => d && onChange(iso(d))}
          />
          <Button kind="link" title="Done" onPress={() => setOpen(false)} />
        </View>
      )}
      {!!error && <Text style={kit.fieldError}>{error}</Text>}
    </View>
  )
}

/** Pick one from a list, as an iPhone action sheet. */
export function chooseFrom<T extends string>(title: string, options: readonly Option<T>[], onPick: (value: T) => void): void {
  ActionSheetIOS.showActionSheetWithOptions({ title, options: [...options.map((o) => o.label), 'Cancel'], cancelButtonIndex: options.length }, (i) => {
    if (options[i]) onPick(options[i].value)
  })
}

/** A tappable field that opens a chooser, showing the current choice. */
export function SelectField({ label, value, placeholder, onPress }: { label: string; value: string | null; placeholder: string; onPress: () => void }) {
  return (
    <View style={kit.field}>
      <Text style={kit.fieldLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? placeholder}`}
        onPress={() => {
          tap()
          onPress()
        }}
        style={[kit.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
      >
        <Text style={{ fontFamily: fonts.body, fontSize: 17, color: value ? colors.ink : colors.muted }}>{value ?? placeholder}</Text>
        <Text style={kit.chevron}>›</Text>
      </Pressable>
    </View>
  )
}

/** An on/off switch with a title and a line under it. */
export function SwitchRow({ title, text, value, onChange, icon }: { title: string; text?: string; value: boolean; onChange: (on: boolean) => void; icon?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[2] }}>
      {icon}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[kit.p, kit.strong]}>{title}</Text>
        {text && <Text style={kit.hint}>{text}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.line }} accessibilityLabel={title} />
    </View>
  )
}

/** Tabs inside a page, like "People · My plan · Nice to know". */
export function Segmented<T extends string>({ options, value, onChange }: { options: readonly { key: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.paperTint, borderRadius: radius.md, padding: 3 }} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.key === value
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              tap()
              onChange(o.key)
            }}
            style={{
              flex: 1,
              minHeight: 40,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.md - 3,
              backgroundColor: on ? colors.card : 'transparent',
              shadowColor: '#000',
              shadowOpacity: on ? 0.08 : 0,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 1 },
            }}
          >
            <Text style={{ fontFamily: on ? fonts.semibold : fonts.medium, fontSize: 15, color: on ? colors.ink : colors.muted }}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const ageText = (age: number, top: number) => (age >= top ? `${top}+` : String(age))

/** Youngest and oldest age, each on its own slider. */
export function AgeRange({ legend, min, max, value, onChange }: { legend: string; min: number; max: number; value: readonly [number, number]; onChange: (next: [number, number]) => void }) {
  const [low, high] = value
  const slider = (label: string, v: number, set: (n: number) => void) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
      <Text style={[kit.hint, { width: 64 }]}>{label}</Text>
      <Slider
        style={{ flex: 1, height: 40 }}
        minimumValue={min}
        maximumValue={max}
        step={1}
        value={v}
        onValueChange={set}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.line}
        accessibilityLabel={label === 'From' ? 'Youngest age' : 'Oldest age'}
        accessibilityValue={{ text: `${ageText(v, max)} years` }}
      />
    </View>
  )
  return (
    <View style={{ gap: space[1] }}>
      <Text style={kit.fieldLabel}>{legend}</Text>
      <Text style={kit.p}>
        <Text style={kit.strong}>{ageText(low, max)}</Text> to <Text style={kit.strong}>{ageText(high, max)}</Text>
      </Text>
      {slider('From', low, (n) => onChange([Math.min(n, high), high]))}
      {slider('To', high, (n) => onChange([low, Math.max(n, low)]))}
    </View>
  )
}

/** Tick people from a list, up to `room`. */
export function PeoplePicker({
  people,
  chosen,
  room,
  onChange,
}: {
  people: { profile_id: string; display_name: string; photo_path: string | null }[]
  chosen: string[]
  room: number
  onChange: (next: string[]) => void
}) {
  return (
    <View style={{ borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, overflow: 'hidden' }}>
      {people.map((p, i) => {
        const on = chosen.includes(p.profile_id)
        const full = !on && chosen.length >= room
        return (
          <Pressable
            key={p.profile_id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on, disabled: full }}
            disabled={full}
            onPress={() => {
              tap()
              onChange(on ? chosen.filter((x) => x !== p.profile_id) : [...chosen, p.profile_id])
            }}
            style={[{ flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[3], opacity: full ? 0.4 : 1 }, i > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}
          >
            <Avatar name={p.display_name} path={p.photo_path} size={36} rounded={18} />
            <Text style={[kit.p, { flex: 1 }]}>{p.display_name}</Text>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 7,
                borderWidth: 2,
                borderColor: on ? colors.accent : colors.line,
                backgroundColor: on ? colors.accent : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {on && <Check size={15} color={colors.onAccent} strokeWidth={3} />}
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}
