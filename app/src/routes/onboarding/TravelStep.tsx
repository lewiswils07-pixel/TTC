import { useEffect, useState } from 'react'
import { TextField } from '../../components/Field'
import { InterestPicker } from '../../components/InterestPicker'
import { ActionBar, SaveError } from '../../components/Form'
import { ChipChoice } from '../../components/ChipChoice'
import { brand } from '../../lib/brand'
import { rules } from '../../lib/rules'
import { DIETS, INTERESTS_MIN, INTERESTS_TO_PICK, HOLIDAY_QUESTIONS, ROOM_SHARING, STYLE_QUESTIONS, type HolidayPrefs } from '../../lib/options'
import { myDiet, saveDiet, saveInterests, saveMore, saveStyleAndPreferences, type Interest } from '../../lib/profile'
import { useChecks } from '../../lib/useChecks'
import { checkInterests } from '../../lib/validation'
import { type StepProps, useStepSubmit } from './shared'

type StyleAnswers = Record<(typeof STYLE_QUESTIONS)[number]['key'], string[]>

/** Interests and travel style on one screen (Claude Design, 15 Oct). After sign-up it also edits holiday preferences and the rest. */
/** The design's order: money and planning first, then how the days feel (Claude Design, 17 Oct). */
const STEP_STYLE_ORDER = ['budget', 'travel_style', 'pace', 'moving', 'travel_often', 'booking', 'group_size'] as const

export function TravelStep({ userId, data, interests, onDone }: StepProps & { interests: Interest[] }) {
  const p = data.profile
  const editing = !!p.onboarded_at
  const [selected, setSelected] = useState<number[]>(data.interestIds)
  const errors = { interests: checkInterests(selected) }
  const { shown, validateAll } = useChecks(errors)
  const prefs = data.preferences
  const more = data.more
  // Your travel style (Lewis, 11 Oct): one answer to each, all optional.
  const [style, setStyle] = useState<StyleAnswers>(() => Object.fromEntries(STYLE_QUESTIONS.map((q) => [q.key, p[q.key] ? [p[q.key]!] : []])) as StyleAnswers)
  const [travellingWith, setTravellingWith] = useState(p.travelling_with ?? '')
  const [room, setRoom] = useState<string[]>(p.room_sharing ? [p.room_sharing] : [])
  const [holiday, setHoliday] = useState<HolidayPrefs>(() => more?.holiday_prefs ?? {})
  const [diet, setDiet] = useState<string[] | null>(null)
  useEffect(() => {
    myDiet(userId).then(setDiet, () => setDiet([]))
  }, [userId])

  // All optional, holiday questions too (Lewis, 13 Oct: testers were stopped by "Please choose at least one").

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
      prefs,
    )
    if (editing && more) await saveMore(userId, { holiday_prefs: holiday })
    if (editing && diet) await saveDiet(userId, diet)
  }, onDone)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (validateAll()) void submit()
      }}
      noValidate
    >
      <section className="step-section" aria-labelledby="interests-heading">
        <h2 id="interests-heading" className="step-section-title">
          Interests
        </h2>
        <p className="hint">
          Pick {INTERESTS_MIN} to {INTERESTS_TO_PICK} you love most, and meet people who love them too.
        </p>
        <InterestPicker interests={interests} selected={selected} onChange={setSelected} max={INTERESTS_TO_PICK} error={shown('interests')} />
      </section>

      {/* All optional, and there are no wrong answers. Sign-up is only interests (Lewis, 17 Nov: in and done in a minute). */}
      {editing ? (
        <section className="step-section" aria-labelledby="style-heading">
          <h2 id="style-heading" className="step-section-title">
            Your travel style
          </h2>
          {STEP_STYLE_ORDER.map((key) => STYLE_QUESTIONS.find((q) => q.key === key)!).map((q) => (
            <ChipChoice<string> key={q.key} name={q.key} legend={q.label} options={q.options} selected={style[q.key]} onChange={(v) => setStyle((x) => ({ ...x, [q.key]: v }))} grid />
          ))}
          {/* Survey: sharing a twin room saves the single supplement. Shown on your card. */}
          <ChipChoice<string> name="room_sharing" legend="Happy to share a twin room?" options={ROOM_SHARING} selected={room} onChange={setRoom} grid />
        </section>
      ) : (
        <p className="hint">That’s all for now. Add your travel style and a few words later, from Me.</p>
      )}

      {editing && more && (
        <section className="card form-card" aria-labelledby="holiday-heading">
          <div className="section-head">
            <h2 id="holiday-heading" className="card-title">
              Holiday preferences
            </h2>
            <span className="tag tag-plus">{brand.plusName}</span>
          </div>
          <p className="hint">More information about your travel interests helps us improve the quality of your matches. Pick as many as apply in each.</p>
          {HOLIDAY_QUESTIONS.map((q) => (
            <ChipChoice<string>
              key={q.key}
              name={`holiday-${q.key}`}
              legend={q.label}
              options={q.options}
              selected={holiday[q.key] ?? []}
              onChange={(v) => setHoliday((h) => ({ ...h, [q.key]: v.length ? v : undefined }))}
              multiple
            />
          ))}
        </section>
      )}

      {editing && (
        <section className="card form-card" aria-labelledby="personal-heading">
          <h2 id="personal-heading" className="card-title">
            About you
          </h2>
          <fieldset className="field" data-field="diet">
            <legend>Food (optional)</legend>
            <div className="chips chips-compact chips-light">
              {DIETS.map((d) => {
                const checked = !!diet?.includes(d.value)
                return (
                  <label className="chip" key={d.value}>
                    <input
                      type="checkbox"
                      name="diet"
                      value={d.value}
                      checked={checked}
                      onChange={() => setDiet((list) => (checked ? (list ?? []).filter((x) => x !== d.value) : [...(list ?? []), d.value]))}
                    />
                    <span>{d.label}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
          <TextField
            name="travelling-with"
            label="Travelling with someone? (optional)"
            hint="For example, “usually with my sister Jo”. Shown on your card."
            maxLength={rules.profile.travellingWithMax}
            value={travellingWith}
            onChange={(e) => setTravellingWith(e.target.value)}
          />
        </section>
      )}

      <SaveError error={error} />
      <ActionBar
        busy={busy}
        label={editing ? 'Save' : 'Finish'}
        arrow={false}
        note={
          <span aria-live="polite">
            <strong>{selected.length}</strong> picked · {INTERESTS_MIN} to {INTERESTS_TO_PICK}
          </span>
        }
      />
    </form>
  )
}
