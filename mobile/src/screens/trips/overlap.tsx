// Everyone's dates on one timeline, with the best days to meet picked out (as the web app's DateOverlap).
import { Text, View } from 'react-native'
import { addDays, daysBetween, shortDates } from '@lib/dates'
import { bestDays, type Stay } from '@lib/overlap'
import { colors, fonts, radius, space } from '../../theme'
import { Card, s as kit } from '../../ui/kit'

const MAX_LANES = 6
const monthName = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' })

export function DateOverlap({ city, mine, others }: { city: string; mine: Stay; others: (Stay & { name: string })[] }) {
  const lanes = others.slice(0, MAX_LANES)
  const all = [mine, ...lanes]
  const first = all.reduce((a, s) => (s.start < a ? s.start : a), mine.start)
  const last = all.reduce((a, s) => (s.end > a ? s.end : a), mine.end)
  const pad = Math.max(2, Math.round((daysBetween(first, last) + 1) * 0.15))
  const from = addDays(first, -pad)
  const total = daysBetween(from, addDays(last, pad)) + 1
  const pct = (iso: string) => `${(daysBetween(from, iso) / total) * 100}%` as const
  const width = (s: Stay) => `${((daysBetween(s.start, s.end) + 1) / total) * 100}%` as const
  const step = Math.max(1, Math.ceil(total / 6))
  const ticks = Array.from({ length: Math.ceil(total / step) }, (_, i) => addDays(from, i * step))
  const months = [...new Set([first, last].map((d) => monthName.format(new Date(`${d}T00:00:00Z`))))].join('–')
  const best = bestDays(mine, lanes)
  const summary = best ? `Best days to meet: ${shortDates(best.start, best.end)}` : 'No one is there on your exact dates yet'
  const NAME = 70

  return (
    <Card style={{ gap: space[3] }}>
      <View accessible accessibilityLabel={`Who’s in ${city} when. ${summary}.`} style={{ gap: space[2] }}>
        <Text style={[kit.hint, { fontFamily: fonts.semibold }]}>
          {city} · {months}
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ width: NAME }} />
          <View style={{ flex: 1, height: 18 }}>
            {ticks.map((t) => (
              <Text key={t} style={{ position: 'absolute', left: pct(t), fontSize: 12, color: colors.muted, fontFamily: fonts.medium }}>
                {Number(t.slice(8, 10))}
              </Text>
            ))}
          </View>
        </View>
        <View>
          {best && (
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: NAME, right: 0 }}>
              <View style={{ position: 'absolute', top: 0, bottom: 0, left: pct(best.start), width: width(best), backgroundColor: colors.goldTint, borderRadius: 6 }} />
            </View>
          )}
          {[{ ...mine, name: 'You' }, ...lanes].map((s, i) => (
            <View key={`${s.name}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', height: 28 }}>
              <Text numberOfLines={1} style={{ width: NAME, fontFamily: i === 0 ? fonts.bold : fonts.medium, fontSize: 14, color: colors.ink }}>
                {s.name}
              </Text>
              <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.paperTint }}>
                <View style={{ position: 'absolute', top: 0, bottom: 0, left: pct(s.start), width: width(s), borderRadius: 5, backgroundColor: i === 0 ? colors.accent : colors.inkSoft }} />
              </View>
            </View>
          ))}
        </View>
      </View>
      <Text style={kit.p}>{best ? <Text style={kit.strong}>{summary}</Text> : summary}</Text>
    </Card>
  )
}
