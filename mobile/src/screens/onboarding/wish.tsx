// Step 3: places they'd love to go, then the back of their card in their own words. Same saving as the web app's
// WishStep: one optional answer at sign-up, all of them when editing.
import { Plus, X } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ANSWER_MAX_CHARS, ANSWER_MAX_WORDS, ANSWERS_TO_PICK, checkAnswer, questionText, saveCard, wordCount, type CardAnswer } from '@lib/card'
import { cityLabel, searchCities, searchPlaces, type City } from '@lib/cities'
import { clearDrafts, useDraft } from '@lib/draft'
import { messageOf } from '@lib/errors'
import { rules } from '@lib/rules'
import { addToWishlist, listWishlist, popularDestinations, removeFromWishlist, type PopularPlace, type WishlistItem } from '@lib/trips'
import { useChecks } from '@lib/useChecks'
import { useStepSubmit, type StepProps } from '@web/routes/onboarding/shared'
import { colors, fonts, radius, space } from '../../theme'
import { ActionBar, chooseQuestion, CityPicker, TextArea } from '../../ui/forms'
import { Button, Card, H2, s as kit, tap } from '../../ui/kit'

export function WishStep({ userId, data, onDone }: StepProps) {
  const editing = !!data.profile.onboarded_at
  return (
    <View style={{ gap: space[5] }}>
      <WishlistPicker />
      {!data.card ? <FinishOnly editing={editing} onDone={onDone} /> : editing ? <CardStep userId={userId} data={data} onDone={onDone} /> : <OneAnswer userId={userId} data={data} onDone={onDone} />}
    </View>
  )
}

function FinishOnly({ editing, onDone }: { editing: boolean; onDone: () => Promise<void> }) {
  const { busy, error, submit } = useStepSubmit(async () => {}, onDone)
  return <ActionBar title={editing ? 'Done' : 'Finish'} busy={busy} error={error} onPress={() => void submit()} />
}

/** Suggested places, when no one has trips planned yet to suggest from. */
const PLACE_IDEAS = ['Seville', 'Vienna', 'Lisbon', 'Kyoto']

/** Places I'd love to go: search, saved chips with ×, and a few ideas to add. Each change saves straight away. */
export function WishlistPicker() {
  const [items, setItems] = useState<WishlistItem[] | null | undefined>(undefined)
  const [popular, setPopular] = useState<PopularPlace[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pickerKey, setPickerKey] = useState(0)

  const load = () => listWishlist().then(setItems, (e) => setError(messageOf(e)))
  useEffect(() => {
    void load()
    popularDestinations().then(setPopular, () => undefined)
  }, [])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  async function add(city: City | null) {
    if (!city) return
    setPickerKey((k) => k + 1)
    if (items?.some((i) => i.city_id === city.id)) return setError(`${city.name} is already on your list.`)
    await run(() => addToWishlist(city))
  }

  async function addIdea(name: string) {
    await run(async () => {
      const city = (await searchCities(name)).find((c) => c.name === name)
      if (city) await addToWishlist(city)
    })
  }

  if (items === null) return null
  const saved = items ?? []
  const savedNames = new Set(saved.map((i) => i.city.name))
  const full = saved.length >= rules.wishlist.max
  const ideas = (popular.length ? popular.map((x) => x.city) : PLACE_IDEAS).filter((n) => !savedNames.has(n)).slice(0, 4)

  return (
    <View style={{ gap: space[3] }}>
      {!full && (
        <CityPicker
          key={pickerKey}
          label="Places you’d love to go"
          hint="A country, town or city"
          value={null}
          onChange={(c) => void add(c)}
          search={searchPlaces}
          placeholder="Start typing a place"
        />
      )}
      {saved.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          {saved.map((item) => (
            <Pressable
              key={item.city_id}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${cityLabel(item.city)}`}
              disabled={busy}
              onPress={() => {
                tap()
                void run(() => removeFromWishlist(item.city))
              }}
              style={chip(true)}
            >
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.accentDeep }}>{item.city.name}</Text>
              <X size={15} color={colors.accentDeep} />
            </Pressable>
          ))}
        </View>
      )}
      {full && <Text style={kit.hint}>Your list is full. Remove a place to add another.</Text>}
      {!full && ideas.length > 0 && (
        <>
          <Text style={[kit.hint, { fontFamily: fonts.semibold }]}>Ideas to add</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            {ideas.map((name) => (
              <Pressable
                key={name}
                accessibilityRole="button"
                disabled={busy}
                onPress={() => {
                  tap()
                  void addIdea(name)
                }}
                style={chip(false)}
              >
                <Plus size={15} color={colors.muted} />
                <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.ink }}>{name}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      {!!error && <Text style={kit.fieldError}>{error}</Text>}
    </View>
  )
}

const chip = (on: boolean) =>
  ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: on ? colors.accent : colors.line,
    backgroundColor: on ? colors.accentTint : colors.card,
  }) as const

/** The question they start with; "Change question" picks another. */
const FIRST_QUESTION = 'perfect_holiday'

/** One card answer at sign-up, optional. More can be added from Me. */
function OneAnswer({ userId, data, onDone }: StepProps) {
  const existing = data.card?.card_answers ?? []
  const [answer, setAnswer] = useDraft<CardAnswer>('card.one', existing[0] ?? { q: FIRST_QUESTION, a: '' })
  const errors = { a: answer.a.trim() ? checkAnswer(answer) : null }
  const { shown, touch, validateAll } = useChecks(errors)
  const { busy, error, submit } = useStepSubmit(async () => {
    await saveCard(userId, [answer, ...existing.slice(1, ANSWERS_TO_PICK)])
    clearDrafts('card.')
  }, onDone)

  return (
    <View style={{ gap: space[3] }}>
      <H2>In your own words</H2>
      <Text style={kit.hint}>Optional · shown on your card</Text>
      <Card style={{ gap: space[3] }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }}>{questionText(answer.q)}</Text>
        <Button
          kind="link"
          title="Change question"
          style={{ alignItems: 'flex-start', paddingHorizontal: 0 }}
          onPress={() => chooseQuestion(new Set(), false, (q) => setAnswer({ ...answer, q: q || FIRST_QUESTION }))}
        />
        <TextArea
          label="Your answer"
          maxLength={ANSWER_MAX_CHARS}
          value={answer.a}
          onChangeText={(a) => {
            setAnswer({ ...answer, a })
            if (wordCount(a) > ANSWER_MAX_WORDS) touch('a')
          }}
          onBlur={() => touch('a')}
          error={shown('a')}
        />
      </Card>
      <ActionBar
        title="Finish"
        busy={busy}
        error={error}
        onPress={() => {
          if (validateAll()) void submit()
        }}
      >
        <Button kind="secondary" title="Skip for now" disabled={busy} onPress={() => void onDone()} />
      </ActionBar>
    </View>
  )
}

/** The word limit shows (in red) once an answer gets this long. */
const WORDS_WARNING = ANSWER_MAX_WORDS - 5
const EMPTY_ANSWERS: CardAnswer[] = Array.from({ length: ANSWERS_TO_PICK }, () => ({ q: '', a: '' }))

function CardStep({ userId, data, onDone }: StepProps) {
  const [answers, saveAnswers] = useDraft<CardAnswer[]>(
    'card.answers',
    EMPTY_ANSWERS.map((empty, i) => (data.card?.card_answers ?? [])[i] ?? empty),
  )
  const errors = Object.fromEntries(answers.map((x, i) => [`a${i}`, x.q ? (x.a.trim() ? checkAnswer(x) : 'Please answer this question, or choose “No question”.') : null])) as Record<
    string,
    string | null
  >
  const { shown, touch, validateAll } = useChecks(errors)
  const { busy, error, submit } = useStepSubmit(async () => {
    await saveCard(userId, answers)
    clearDrafts('card.')
  }, onDone)
  const set = (i: number, change: Partial<CardAnswer>) => saveAnswers(answers.map((x, j) => (j === i ? { ...x, ...change } : x)))

  return (
    <View style={{ gap: space[4] }}>
      {answers.map((answer, i) => {
        const taken = new Set(answers.filter((_, j) => j !== i).map((x) => x.q))
        const words = wordCount(answer.a)
        const near = words >= WORDS_WARNING || answer.a.length >= ANSWER_MAX_CHARS - 30
        return (
          <Card key={i} style={{ gap: space[3] }}>
            <Text style={kit.fieldLabel}>
              Question {i + 1} of {ANSWERS_TO_PICK}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                tap()
                chooseQuestion(taken, true, (q) => set(i, q ? { q } : { q, a: '' }))
              }}
              style={[kit.input, { justifyContent: 'center', paddingVertical: 12 }]}
            >
              <Text style={{ fontFamily: answer.q ? fonts.serif : fonts.body, fontSize: answer.q ? 19 : 17, color: answer.q ? colors.ink : colors.muted }}>
                {answer.q ? questionText(answer.q) : 'Choose a question (optional)'}
              </Text>
            </Pressable>
            {!!answer.q && (
              <TextArea
                label="Your answer"
                hint={near ? (words >= WORDS_WARNING ? `Maximum of ${ANSWER_MAX_WORDS} words` : `${ANSWER_MAX_CHARS - answer.a.length} characters left`) : undefined}
                maxLength={ANSWER_MAX_CHARS}
                count={false}
                value={answer.a}
                onChangeText={(a) => {
                  set(i, { a })
                  if (wordCount(a) > ANSWER_MAX_WORDS) touch(`a${i}`)
                }}
                onBlur={() => touch(`a${i}`)}
                error={shown(`a${i}`)}
              />
            )}
          </Card>
        )
      })}
      <ActionBar
        title="Save"
        busy={busy}
        error={error}
        onPress={() => {
          if (validateAll()) void submit()
        }}
      />
    </View>
  )
}
