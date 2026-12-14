// Pick a trip's dates on a calendar: tap the first day, then the last (as the web app's DateRangePicker).
import { ChevronLeft, ChevronRight } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { addDays, dateReadback, daysBetween, isoDate } from '@lib/dates'
import { colors, fonts, space } from '../../theme'
import { s as kit, tap } from '../../ui/kit'

const monthTitle = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const fullDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const minIso = (a: string, b: string) => (a < b ? a : b)

type Props = { start: string; end: string; min: string; max: string; maxDays: number; onChange: (start: string, end: string) => void; error?: string | null; legend?: string }

export function DateRangePicker({ start, end, min, max, maxDays, onChange, error, legend = 'When are you going?' }: Props) {
  const [month, setMonth] = useState(() => (start || min).slice(0, 7) + '-01')
  const choosingEnd = !!start && !end
  const lead = (new Date(`${month}T00:00:00Z`).getUTCDay() + 6) % 7
  const nextMonth = isoDate(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1))
  const prevMonth = isoDate(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 2, 1))
  const days = daysBetween(month, nextMonth)
  const lastAllowed = choosingEnd ? minIso(max, addDays(start, maxDays - 1)) : max
  const canBack = month > min.slice(0, 7) + '-01'
  const canNext = nextMonth <= max

  function pick(day: string) {
    tap()
    if (!start || end || day < start) onChange(day, '')
    else onChange(start, day)
  }
  const readback = dateReadback(start, end)
  const cells: (string | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length: days }, (_, i) => addDays(month, i))]

  return (
    <View style={{ gap: space[2] }}>
      <Text style={kit.fieldLabel}>{legend}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          disabled={!canBack}
          onPress={() => setMonth(prevMonth)}
          hitSlop={10}
          style={{ opacity: canBack ? 1 : 0.3, padding: space[2] }}
        >
          <ChevronLeft size={24} color={colors.accent} />
        </Pressable>
        <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }} accessibilityLiveRegion="polite">
          {monthTitle.format(new Date(`${month}T00:00:00Z`))}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          disabled={!canNext}
          onPress={() => setMonth(nextMonth)}
          hitSlop={10}
          style={{ opacity: canNext ? 1 : 0.3, padding: space[2] }}
        >
          <ChevronRight size={24} color={colors.accent} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {WEEKDAYS.map((d, i) => (
          <Text key={i} style={{ width: `${100 / 7}%`, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 13, color: colors.muted, paddingBottom: 4 }}>
            {d}
          </Text>
        ))}
        {cells.map((day, i) => {
          if (!day) return <View key={`b${i}`} style={{ width: `${100 / 7}%`, height: 44 }} />
          const ends = day === start || day === end
          const inRange = !!start && !!end && day > start && day < end
          const off = day < min || day > lastAllowed
          return (
            <View key={day} style={{ width: `${100 / 7}%`, height: 44, padding: 2 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={fullDay.format(new Date(`${day}T00:00:00Z`))}
                accessibilityState={{ selected: ends, disabled: off }}
                disabled={off}
                onPress={() => pick(day)}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: ends ? colors.accent : inRange ? colors.accentTint : 'transparent' }}
              >
                <Text style={{ fontFamily: ends ? fonts.bold : fonts.medium, fontSize: 16, color: ends ? colors.onAccent : off ? colors.line : colors.ink }}>{Number(day.slice(8, 10))}</Text>
              </Pressable>
            </View>
          )
        })}
      </View>
      <Text style={readback ? [kit.p, kit.strong] : kit.hint} accessibilityLiveRegion="polite">
        {readback ?? (choosingEnd ? 'Now tap your last day.' : 'Tap your first day.')}
      </Text>
      {!!error && <Text style={kit.fieldError}>{error}</Text>}
    </View>
  )
}
