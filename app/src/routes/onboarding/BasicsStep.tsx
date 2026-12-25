import { CloseIcon } from '../../components/Icons'
import { Camera, Check, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { CityPicker } from '../../components/CityPicker'
import { FieldError, TextField } from '../../components/Field'
import { ActionBar, SaveError } from '../../components/Form'
import { Dropdown } from '../../components/Dropdown'
import { cityLabel, type City } from '../../lib/cities'
import { clearDrafts, useDraft } from '../../lib/draft'
import { messageOf } from '../../lib/errors'
import { clearMyLocation, locateMe } from '../../lib/location'
import { saveMeetPreferences } from '../../lib/filters'
import { rules } from '../../lib/rules'
import { GENDERS, MAX_PREF_AGE, MIN_AGE, ageFromDate, PHOTO_BOOK_MAX, MONTHS, type Gender } from '../../lib/options'
import { addBookPhoto, photoUrl, preparePhoto, removeBookPhoto, uploadPhoto, usePhotoUrl } from '../../lib/photo'
import { forgetExtras } from '../../lib/member'
import { useConfirm } from '../../lib/useConfirm'
import { saveAboutMe, saveBasics } from '../../lib/profile'
import { useChecks } from '../../lib/useChecks'
import { birthDate, checkBirthDate, checkChosen, checkName } from '../../lib/validation'
import { type StepProps, useStepSubmit } from './shared'

export function BasicsStep({ userId, data, onDone }: StepProps) {
  const p = data.profile
  const [name, setName] = useDraft('basics.name', p.display_name ?? '')
  const [dobDay, setDobDay] = useDraft('basics.day', p.birth_date ? String(Number(p.birth_date.slice(8, 10))) : '')
  const [dobMonth, setDobMonth] = useDraft('basics.month', p.birth_date ? String(Number(p.birth_date.slice(5, 7))) : '')
  const [dobYear, setDobYear] = useDraft('basics.year', p.birth_date ? p.birth_date.slice(0, 4) : p.birth_year ? String(p.birth_year) : '')
  const [gender, setGender] = useDraft<Gender[]>('basics.gender', p.gender ? [p.gender] : [])
  const [city, setCity] = useDraft<City | null>('basics.city', p.home_city)
  // "Use my location" (Lewis, 6 Oct): sets the nearest town; can be used again after a move.
  const [locating, setLocating] = useState(false)
  const [located, setLocated] = useState(false)
  const [locateError, setLocateError] = useState<string | null>(null)
  async function locate() {
    setLocating(true)
    setLocateError(null)
    try {
      setCity(await locateMe())
      setLocated(true)
    } catch (err) {
      setLocateError(messageOf(err))
    } finally {
      setLocating(false)
    }
  }

  // Who they'd like to meet, asked at sign-up too (Lewis, 11 Oct, like Hinge).
  const prefs = data.preferences
  // Who they see is chosen in Filters now (Claude Design, 15 Oct); until then, people around their own age
  // (round 6 testers: 18 to 99+ mixed students with retirees). Widened from 10 to 15 years either side so the
  // app doesn't look empty while membership is small (round 9, 25 Dec); members change it in Filters.
  const genders = prefs.genders
  const chosenAges: [number, number] = [prefs.age_min, Math.min(prefs.age_max, MAX_PREF_AGE)]
  const agesSet = prefs.age_min !== MIN_AGE || prefs.age_max < MAX_PREF_AGE
  const dob = birthDate(dobDay, dobMonth, dobYear)
  const myAge = dob ? ageFromDate(dob) : null
  const suggested = !agesSet && myAge !== null && myAge >= MIN_AGE
  const ages: [number, number] = suggested ? [Math.max(MIN_AGE, myAge - rules.age.suggestedSpread), Math.min(MAX_PREF_AGE, myAge + rules.age.suggestedSpread)] : chosenAges
  const distance = prefs.max_distance_km
  // The photo and a few words sit on this first screen too (Claude Design, 15 Oct). Both optional.
  const photo = usePhotoPick(p.photo_path)
  const [headline, setHeadline] = useDraft('basics.headline', p.headline ?? '')
  const [bio, setBio] = useDraft('basics.bio', p.bio ?? '')

  const errors = {
    name: checkName(name),
    birthDate: checkBirthDate(dobDay, dobMonth, dobYear),
    gender: checkChosen('your gender')(gender),
    city: city ? null : 'Please choose your home city from the list.',
  }
  const { shown, touch, validateAll } = useChecks(errors)
  // Once the year is in, check the date as soon as a day or month list closes.
  const checkDob = () => {
    if (dobYear.length === 4) touch('birthDate')
  }

  const { busy, error, submit } = useStepSubmit(async () => {
    // A town typed in by hand replaces any exact spot saved before.
    if (!located && city!.id !== p.home_city?.id) await clearMyLocation(userId)
    await saveBasics(userId, { display_name: name.trim(), birth_date: birthDate(dobDay, dobMonth, dobYear), gender: gender[0], home_city_id: city!.id })
    await saveMeetPreferences(userId, { genders, age_min: ages[0], age_max: ages[1], max_distance_km: distance })
    if (photo.blob) await uploadPhoto(userId, photo.blob, p.photo_path)
    if (p.onboarded_at) await saveAboutMe(userId, { headline: headline.trim() || null, bio: bio.trim() || null })
    clearDrafts('basics.')
  }, onDone)

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (validateAll()) void submit()
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="card form-card">
        <TextField
          name="name"
          label="First name"
          autoComplete="given-name"
          maxLength={rules.profile.nameMax + 1}
          value={name}
          error={shown('name')}
          valid={!errors.name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => touch('name')}
        />
        <fieldset className="field" data-field="birthDate" aria-describedby="dob-hint">
          <legend>Date of birth</legend>
          <p className="hint" id="dob-hint">
            You must be {MIN_AGE} or over.
          </p>
          <div className="dob">
            <Dropdown
              label="Day"
              placeholder="Day"
              value={dobDay}
              columns={7}
              invalid={!!shown('birthDate')}
              groups={[{ options: Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })) }]}
              onChange={setDobDay}
              onClose={checkDob}
            />
            <Dropdown
              label="Month"
              placeholder="Month"
              value={dobMonth}
              columns={3}
              invalid={!!shown('birthDate')}
              groups={[{ options: MONTHS.map((m, i) => ({ value: String(i + 1), label: m })) }]}
              onChange={setDobMonth}
              onClose={checkDob}
            />
            <input
              aria-label="Year"
              className="input"
              inputMode="numeric"
              autoComplete="bday-year"
              placeholder="Year"
              maxLength={4}
              value={dobYear}
              aria-invalid={shown('birthDate') ? true : undefined}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '')
                setDobYear(v)
                if (v.length === 4) touch('birthDate')
              }}
              onBlur={() => touch('birthDate')}
            />
          </div>
          <FieldError error={shown('birthDate')} />
        </fieldset>
        <fieldset className="field" data-field="gender">
          <legend>Gender</legend>
          <div className="radio-cards">
            {GENDERS.map((g) => (
              <label key={g.value} className="radio-card">
                <input
                  type="radio"
                  name="gender"
                  value={g.value}
                  checked={gender[0] === g.value}
                  aria-invalid={shown('gender') ? true : undefined}
                  onChange={() => {
                    setGender([g.value as Gender])
                    touch('gender')
                  }}
                />
                <span>{g.label}</span>
              </label>
            ))}
          </div>
          <FieldError error={shown('gender')} />
        </fieldset>
        <p className="tip-box">
          <SlidersHorizontal size={20} strokeWidth={1.8} aria-hidden="true" />
          <span>
            Prefer to meet only women, or people near your age? Choose who you see any time in <strong>Filters</strong>.
          </span>
        </p>
        <div data-field="city" className="home-city">
          <CityPicker
            label="Home city"
            value={city}
            onChange={(c) => {
              setCity(c)
              setLocated(false)
              if (c) touch('city')
            }}
            onBlur={() => touch('city')}
            error={shown('city')}
          />
          <button type="button" className="btn btn-link locate" onClick={locate} disabled={locating}>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
              <circle cx="10" cy="10" r="3" fill="currentColor" />
              <path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            {locating ? 'Finding you…' : 'Use my location'}
          </button>
          {located && city && (
            <p className="hint" role="status">
              We’ve set your home to {cityLabel(city)}. Not quite right? Type your town above instead.
            </p>
          )}
          <FieldError error={locateError} />
        </div>
        <PhotoField pick={photo} />
        {p.onboarded_at && data.more && <PhotoBookEditor userId={userId} start={data.more.photo_book} />}
        {p.onboarded_at && (
          <>
            <div className="field" data-field="headline">
              <label htmlFor="headline">
                You in one line <span className="label-quiet">(optional)</span>
              </label>
              <input
                id="headline"
                className="input"
                maxLength={rules.profile.headlineMax}
                placeholder="For example, happiest with a map and a good coffee."
                aria-describedby="headline-hint"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
              <p className="hint" id="headline-hint">
                Shown under your name on your card
              </p>
            </div>
            <div className="field" data-field="bio">
              <label htmlFor="bio">
                A few words about you <span className="label-quiet">(optional)</span>
              </label>
              <textarea
                id="bio"
                className="textarea"
                maxLength={rules.profile.bioMax}
                placeholder="For example, happiest exploring a new city on foot, with a long lunch at the end."
                aria-describedby="bio-count"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
              <p className="char-count" id="bio-count">
                {bio.length} / {rules.profile.bioMax}
              </p>
            </div>
          </>
        )}
      </div>
      <SaveError error={error} />
      <ActionBar busy={busy || photo.preparing} label={p.onboarded_at ? 'Save' : undefined} />
    </form>
  )
}

/** A chosen photo, made ready (resized) before it's saved. */
function usePhotoPick(savedPath: string | null) {
  const [preview, setPreview] = useState<string | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (savedPath) photoUrl(savedPath).then(setPreview)
  }, [savedPath])

  useEffect(() => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [blob])

  async function pick(file: File | undefined) {
    if (!file) return
    setPreparing(true)
    setError(null)
    try {
      setBlob(await preparePhoto(file))
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setPreparing(false)
    }
  }
  return { preview, blob, preparing, error, pick }
}

const PHOTO_TIPS = ['Just you', 'Face clearly visible', 'Recent', 'Good light']

function PhotoField({ pick }: { pick: ReturnType<typeof usePhotoPick> }) {
  return (
    <fieldset className="field photo-field" data-field="photo">
      <legend>{pick.preview ? 'Your photo' : 'Add a photo'}</legend>
      <div className="photo-row">
        <label className={pick.preview ? 'photo-drop has-photo' : 'photo-drop'} htmlFor="photo">
          {pick.preview ? (
            <img src={pick.preview} alt="Your profile photo" />
          ) : (
            <span className="photo-drop-icon" aria-hidden="true">
              <Camera size={22} strokeWidth={2} />
            </span>
          )}
          <span className={pick.preview ? 'visually-hidden' : undefined}>{pick.preview ? 'Change photo' : 'Add photo'}</span>
        </label>
        <input id="photo" className="visually-hidden" type="file" accept="image/*" onChange={(e) => pick.pick(e.target.files?.[0])} />
        <div className="photo-good">
          <strong>For a great first impression:</strong>
          <ul>
            {PHOTO_TIPS.map((t) => (
              <li key={t}>
                <Check size={16} strokeWidth={2.4} aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>
          {pick.preview && (
            <label className="btn-link" htmlFor="photo">
              Change photo
            </label>
          )}
        </div>
      </div>
      <p className="hint" role="status" aria-live="polite">
        {pick.preparing ? 'Getting your photo ready…' : 'You’ll need a photo to connect with people.'}
      </p>
      <FieldError error={pick.error} />
    </fieldset>
  )
}

/** Up to PHOTO_BOOK_MAX more photos, of you or your trips. Each one saves as soon as it's added. */
function PhotoBookEditor({ userId, start }: { userId: string; start: string[] }) {
  const [book, setBook] = useState(start)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { ask, dialog } = useConfirm()

  async function add(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    setError(null)
    let next = book
    try {
      for (const file of [...files].slice(0, PHOTO_BOOK_MAX - book.length)) {
        next = await addBookPhoto(userId, await preparePhoto(file), next)
        setBook(next)
      }
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
      forgetExtras(userId)
    }
  }

  async function remove(path: string) {
    if (!(await ask({ title: 'Remove this photo?', confirmLabel: 'Remove photo' }))) return
    setError(null)
    try {
      setBook(await removeBookPhoto(userId, path, book))
      forgetExtras(userId)
    } catch (err) {
      setError(messageOf(err))
    }
  }

  return (
    <fieldset className="field photo-book" data-field="photo-book">
      <legend>Photo book (optional)</legend>
      <p className="hint">Add up to {PHOTO_BOOK_MAX} more photos, of you or your trips.</p>
      <ul className="photo-book-grid">
        {book.map((path, i) => (
          <li key={path}>
            <BookThumb path={path} />
            <button type="button" className="photo-book-remove" onClick={() => void remove(path)} aria-label={`Remove photo ${i + 1}`}>
              <CloseIcon />
            </button>
          </li>
        ))}
        {book.length < PHOTO_BOOK_MAX && (
          <li>
            <label className="photo-book-add">
              <input type="file" accept="image/*" multiple className="visually-hidden" disabled={busy} onChange={(e) => void add(e.target.files)} />
              <span aria-hidden="true">+</span>
              {busy ? 'Adding…' : 'Add photos'}
            </label>
          </li>
        )}
      </ul>
      <FieldError error={error} />
      {dialog}
    </fieldset>
  )
}

function BookThumb({ path }: { path: string }) {
  const src = usePhotoUrl(path)
  return src ? <img src={src} alt="" decoding="async" /> : <span className="skeleton" aria-hidden="true" />
}
