// Nice to know: tips members share from their trips (as the web app's CityTips). Sodalis+ members can search and pick a kind.
import { Ellipsis, Lightbulb } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Pressable, Text, TextInput, View } from 'react-native'
import { longDate } from '@lib/dates'
import { messageOf } from '@lib/errors'
import { hasPlus } from '@lib/plan'
import { rules } from '@lib/rules'
import { addTip, checkTip, cityTips, deleteTip, TIP_CATEGORIES, tipLabel, type NewTip, type Tip } from '@lib/tips'
import { colors, fonts, space } from '../../theme'
import { Chip, ChipChoice, TextArea } from '../../ui/forms'
import { Badge, Button, Card, EmptyNote, Field, Loading, Notice, P, s as kit, tap } from '../../ui/kit'
import { onBlocked, safetyMenu } from '../../ui/safety'

function Stars({ rating }: { rating: number }) {
  return (
    <Text accessibilityLabel={`${rating} out of 5 stars`} style={{ fontSize: 15, color: colors.gold }}>
      {'★'.repeat(rating)}
      <Text style={{ color: colors.line }}>{'★'.repeat(5 - rating)}</Text>
    </Text>
  )
}

export function CityTips({ cityId, city, opensOn }: { cityId: number; city: string; opensOn?: string }) {
  const [tips, setTips] = useState<Tip[] | null>(null)
  const [plus, setPlus] = useState(false)
  const [category, setCategory] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const reload = useCallback(() => cityTips(cityId, category, query).then(setTips), [cityId, category, query])

  useEffect(() => {
    hasPlus().then(setPlus, () => undefined)
  }, [])
  useEffect(() => {
    const t = setTimeout(() => reload().catch((e) => setError(messageOf(e))), query ? 300 : 0)
    return () => clearTimeout(t)
  }, [reload, query])
  useEffect(() => onBlocked((_, message) => void reload().then(() => setStatus(message))), [reload])

  const filtering = plus && (category || query.trim())
  function remove(t: Tip) {
    Alert.alert(`Delete your tip about ${t.place}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setError(null)
          try {
            await deleteTip(t.id)
            setStatus('Tip deleted.')
          } catch (e) {
            setError(messageOf(e))
          }
          await reload()
        },
      },
    ])
  }

  return (
    <View style={{ gap: space[4] }}>
      <P muted>Members’ favourite places in {city}, from their own trips.</P>
      {opensOn ? (
        <Card>
          <P>You can share your own tips once your trip starts, on {longDate(opensOn)}.</P>
        </Card>
      ) : adding ? (
        <TipForm
          city={city}
          onCancel={() => setAdding(false)}
          onSave={async (t) => {
            await addTip(cityId, t)
            setAdding(false)
            setStatus('Thanks, your tip is shared.')
            await reload()
          }}
        />
      ) : (
        <Button kind="secondary" title="Share a tip" onPress={() => setAdding(true)} />
      )}
      {plus && (
        <View style={{ gap: space[3] }}>
          <TextInput
            style={kit.input}
            placeholder="Search, e.g. tapas or rooftop"
            placeholderTextColor={colors.muted}
            value={query}
            onChangeText={setQuery}
            clearButtonMode="while-editing"
            accessibilityLabel="Search tips"
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            {TIP_CATEGORIES.map((o) => (
              <Chip key={o.value} label={o.label} on={category === o.value} onPress={() => setCategory(category === o.value ? null : o.value)} />
            ))}
          </View>
        </View>
      )}
      <Notice text={status} kind="success" />
      <Notice text={error} />
      {!tips ? (
        !error && <Loading label="Loading tips…" />
      ) : tips.length === 0 ? (
        <EmptyNote icon={<Lightbulb size={18} color={colors.inkSoft} />}>
          {filtering ? 'No tips match that yet.' : `No tips about ${city} yet.${opensOn ? '' : ' Yours could be the first.'}`}
        </EmptyNote>
      ) : (
        tips.map((t) => (
          <Card key={t.id} style={[{ gap: space[2] }, t.mine && { borderColor: colors.gold, borderWidth: 1 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <Text style={[kit.p, kit.strong, { flex: 1 }]}>{t.place}</Text>
              {t.rating ? <Stars rating={t.rating} /> : null}
              {!t.mine && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Block or report ${t.author}`}
                  hitSlop={10}
                  onPress={() => {
                    tap()
                    safetyMenu(t.author_id, t.author)
                  }}
                >
                  <Ellipsis size={20} color={colors.muted} />
                </Pressable>
              )}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] }}>
              <Badge text={tipLabel(t.category)} />
              <Text style={kit.hint}>{t.mine ? 'Your tip' : t.author}</Text>
              {!t.mine && t.went_on_trip && <Text style={kit.hint}>· Been on a trip here</Text>}
            </View>
            {t.body && <P>{t.body}</P>}
            {t.mine && <Button kind="link" title="Delete" style={{ alignItems: 'flex-start', paddingHorizontal: 0 }} onPress={() => remove(t)} />}
          </Card>
        ))
      )}
    </View>
  )
}

function TipForm({ city, onSave, onCancel }: { city: string; onSave: (t: NewTip) => Promise<void>; onCancel: () => void }) {
  const [tip, setTip] = useState<NewTip>({ category: null, place: '', body: '', rating: null })
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const problem = tried ? checkTip(tip) : null

  async function submit() {
    setTried(true)
    if (checkTip(tip)) return
    setBusy(true)
    setError(null)
    try {
      await onSave(tip)
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card style={{ gap: space[4] }}>
      <ChipChoice legend="What kind of tip?" options={TIP_CATEGORIES} selected={tip.category ? [tip.category] : []} onChange={(v) => setTip({ ...tip, category: v[0] ?? null })} />
      <Field label="The place" maxLength={rules.tips.placeMax} placeholder="e.g. Time Out Market, Cais do Sodré" value={tip.place} onChangeText={(place) => setTip({ ...tip, place })} />
      <TextArea
        label="Why it’s worth knowing (optional)"
        maxLength={rules.tips.textMax}
        placeholder="What did you love? Best time to go?"
        value={tip.body}
        onChangeText={(body) => setTip({ ...tip, body })}
      />
      <View style={{ gap: space[2] }}>
        <Text style={kit.fieldLabel}>Your rating (optional)</Text>
        <View style={{ flexDirection: 'row', gap: space[2] }} accessibilityRole="radiogroup">
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityLabel={`${n} ${n === 1 ? 'star' : 'stars'}`}
              accessibilityState={{ checked: tip.rating === n }}
              onPress={() => {
                tap()
                setTip({ ...tip, rating: n })
              }}
              hitSlop={4}
            >
              <Text style={{ fontSize: 34, color: tip.rating && n <= tip.rating ? colors.gold : colors.line }}>★</Text>
            </Pressable>
          ))}
        </View>
      </View>
      {!!problem && <Text style={kit.fieldError}>{problem}</Text>}
      <Notice text={error} />
      <View style={{ flexDirection: 'row', gap: space[3] }}>
        <Button kind="secondary" flex title="Cancel" onPress={onCancel} />
        <Button flex title={busy ? 'Sharing…' : 'Share tip'} busy={busy} onPress={() => void submit()} />
      </View>
    </Card>
  )
}
