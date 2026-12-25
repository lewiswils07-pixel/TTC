import { CloseIcon } from '../../components/Icons'
import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { CityPicker } from '../../components/CityPicker'
import { Field, FieldError } from '../../components/Field'
import { ActionBar, SaveError } from '../../components/Form'
import { QuestionPicker } from '../../components/QuestionPicker'
import { ANSWER_MAX_CHARS, ANSWER_MAX_WORDS, ANSWERS_TO_PICK, checkAnswer, questionText, saveCard, wordCount, type CardAnswer } from '../../lib/card'
import { cityLabel, searchCities, searchPlaces, type City } from '../../lib/cities'
import { addToWishlist, listWishlist, popularDestinations, removeFromWishlist, type PopularPlace, type WishlistItem } from '../../lib/trips'
import { clearDrafts, useDraft } from '../../lib/draft'
import { messageOf } from '../../lib/errors'
import { rules } from '../../lib/rules'
import { useChecks } from '../../lib/useChecks'
import { type StepProps, useStepSubmit } from './shared'

/** Places they'd love to go, then a line in their own words (Claude Design, 15 Oct). After sign-up it edits all the card answers. */
export function WishStep({ userId, data, onDone }: StepProps) {
  const editing = !!data.profile.onboarded_at
  return (
    <>
      <WishlistPicker />
      {!data.card ? <FinishOnly editing={editing} onDone={onDone} /> : editing ? <CardStep userId={userId} data={data} onDone={onDone} /> : <OneAnswer userId={userId} data={data} onDone={onDone} />}
    </>
  )
}

/** On a database without the back of the card yet: just the button. */
function FinishOnly({ editing, onDone }: { editing: boolean; onDone: () => Promise<void> }) {
  const { busy, error, submit } = useStepSubmit(async () => {}, onDone)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <SaveError error={error} />
      <ActionBar busy={busy} label={editing ? 'Done' : 'Finish'} />
    </form>
  )
}

/** Suggested places, when no one has trips planned yet to suggest from. */
const PLACE_IDEAS = ['Seville', 'Vienna', 'Lisbon', 'Kyoto']

/** Places I'd love to go: search, saved chips with ×, and a few ideas to add. Each change saves straight away. */
function WishlistPicker() {
  const [items, setItems] = useState<WishlistItem[] | null | undefined>(undefined)
  const [popular, setPopular] = useState<PopularPlace[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // Changing the key resets the picker after each add.
  const [pickerKey, setPickerKey] = useState(0)

  const load = () => listWishlist().then(setItems, (e) => setError(messageOf(e)))
  useEffect(() => {
    void load()
    popularDestinations().then(setPopular)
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
    <section className="step-section wish" aria-label="Places you’d love to go">
      {!full && <CityPicker key={pickerKey} label="Places you’d love to go" hint="A country, town or city" value={null} onChange={add} search={searchPlaces} />}
      {saved.length > 0 && (
        <ul className="chip-list wish-chips" aria-label="Saved places">
          {saved.map((item) => (
            <li key={item.city_id}>
              <button type="button" className="chip-remove" aria-label={`Remove ${cityLabel(item.city)}`} disabled={busy} onClick={() => run(() => removeFromWishlist(item.city))}>
                {item.city.name} <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
      {full && <p className="hint">Your list is full. Remove a place to add another.</p>}
      {!full && ideas.length > 0 && (
        <>
          <p className="wish-ideas-label">Ideas to add</p>
          <ul className="chip-list wish-ideas">
            {ideas.map((name) => (
              <li key={name}>
                <button type="button" className="chip-idea" disabled={busy} onClick={() => void addIdea(name)}>
                  <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <FieldError error={error} />
    </section>
  )
}

/** The question they start with; "Change question" picks another. */
const FIRST_QUESTION = 'perfect_holiday'

/** One card answer at sign-up, optional. More can be added from Profile. */
function OneAnswer({ userId, data, onDone }: StepProps) {
  const existing = data.card?.card_answers ?? []
  const [answer, setAnswer] = useDraft<CardAnswer>('card.one', existing[0] ?? { q: FIRST_QUESTION, a: '' })
  const [changing, setChanging] = useState(false)
  const errors = { a: answer.a.trim() ? checkAnswer(answer) : null }
  const { shown, touch, validateAll } = useChecks(errors)
  const { busy, error, submit } = useStepSubmit(async () => {
    await saveCard(userId, [answer, ...existing.slice(1, ANSWERS_TO_PICK)])
    clearDrafts('card.')
  }, onDone)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (validateAll()) void submit()
      }}
      noValidate
    >
      <section className="step-section" aria-labelledby="own-words">
        <h2 id="own-words" className="step-section-title">
          In your own words
        </h2>
        <p className="hint">Optional · shown on your card</p>
        <div className="card own-words">
          {changing ? (
            <Field name="q" label="Choose a question">
              {({ id, describedBy }) => (
                <QuestionPicker
                  id={id}
                  value={answer.q}
                  taken={new Set()}
                  describedBy={describedBy}
                  onChange={(q) => {
                    setAnswer({ ...answer, q: q || FIRST_QUESTION })
                    setChanging(false)
                  }}
                />
              )}
            </Field>
          ) : (
            <div className="own-words-head">
              <p className="own-words-q" id="own-words-q">
                {questionText(answer.q)}
              </p>
              <button type="button" className="btn-link" onClick={() => setChanging(true)}>
                Change question
              </button>
            </div>
          )}
          <textarea
            className="input textarea card-answer"
            rows={3}
            maxLength={ANSWER_MAX_CHARS}
            aria-labelledby="own-words-q"
            aria-describedby="own-words-count"
            aria-invalid={shown('a') ? true : undefined}
            value={answer.a}
            onChange={(e) => {
              setAnswer({ ...answer, a: e.target.value })
              if (wordCount(e.target.value) > ANSWER_MAX_WORDS) touch('a')
            }}
            onBlur={() => touch('a')}
          />
          <p className="char-count" id="own-words-count">
            {answer.a.length} / {ANSWER_MAX_CHARS}
          </p>
          <FieldError error={shown('a')} />
        </div>
      </section>
      <SaveError error={error} />
      <div className="action-bar action-bar-stack">
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? 'Saving…' : 'Finish'}
        </button>
        <button type="button" className="btn btn-quiet btn-block" disabled={busy} onClick={() => void onDone()}>
          Skip for now
        </button>
      </div>
    </form>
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
  const setAnswers = (change: (list: CardAnswer[]) => CardAnswer[]) => saveAnswers(change(answers))
  const errors = Object.fromEntries(
    answers.flatMap((x, i) => [
      // All optional (Lewis, 11 Oct): only a chosen question needs an answer.
      [`q${i}`, null],
      [`a${i}`, x.q ? (x.a.trim() ? checkAnswer(x) : 'Please answer this question, or choose “No question”.') : null],
    ]),
  ) as Record<string, string | null>
  const { shown, touch, validateAll } = useChecks(errors)
  const { busy, error, submit } = useStepSubmit(async () => {
    await saveCard(userId, answers)
    clearDrafts('card.')
  }, onDone)
  const set = (i: number, change: Partial<CardAnswer>) => setAnswers((list) => list.map((x, j) => (j === i ? { ...x, ...change } : x)))

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (validateAll()) void submit()
      }}
      noValidate
    >
      {answers.map((answer, i) => {
        const taken = new Set(answers.filter((_, j) => j !== i).map((x) => x.q))
        const words = wordCount(answer.a)
        return (
          <section className="card form-card card-question" key={i} aria-labelledby={`card-q-${i}`}>
            <h2 id={`card-q-${i}`} className="card-title">
              Question {i + 1} of {ANSWERS_TO_PICK}
            </h2>
            <Field name={`q${i}`} label="Choose a question (optional)" error={shown(`q${i}`)}>
              {({ id, describedBy, invalid }) => (
                <QuestionPicker
                  id={id}
                  value={answer.q}
                  taken={taken}
                  invalid={invalid}
                  describedBy={describedBy}
                  onChange={(q) => {
                    set(i, q ? { q } : { q, a: '' })
                    touch(`q${i}`)
                  }}
                />
              )}
            </Field>
            {answer.q && (
              <Field
                name={`a${i}`}
                label={`Your answer to “${questionText(answer.q)}”`}
                hint={
                  // Only once they're close to a limit (Lewis, 6 Oct).
                  words >= WORDS_WARNING || answer.a.length >= ANSWER_MAX_CHARS - 30 ? (
                    <span className="word-limit" aria-live="polite">
                      {words >= WORDS_WARNING ? `Maximum of ${ANSWER_MAX_WORDS} words` : `${ANSWER_MAX_CHARS - answer.a.length} characters left`}
                    </span>
                  ) : undefined
                }
                error={shown(`a${i}`)}
              >
                {({ id, describedBy, invalid }) => (
                  <textarea
                    id={id}
                    className="input textarea card-answer"
                    rows={3}
                    maxLength={ANSWER_MAX_CHARS}
                    value={answer.a}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => {
                      set(i, { a: e.target.value })
                      if (wordCount(e.target.value) > ANSWER_MAX_WORDS) touch(`a${i}`)
                    }}
                    onBlur={() => touch(`a${i}`)}
                  />
                )}
              </Field>
            )}
          </section>
        )
      })}
      <SaveError error={error} />
      <ActionBar busy={busy} label="Save" />
    </form>
  )
}
