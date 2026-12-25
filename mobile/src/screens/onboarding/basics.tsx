// Step 1, About you: name, date of birth, gender, home town and photo. Once they've joined, the same screen also edits
// the photo book and a few words about them. Same checks and saving as the web app's BasicsStep.
import { Image } from 'expo-image'
import { Camera, Check, LocateFixed, SlidersHorizontal, X } from 'lucide-react-native'
import { useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import { cityLabel, type City } from '@lib/cities'
import { clearDrafts, useDraft } from '@lib/draft'
import { messageOf } from '@lib/errors'
import { saveMeetPreferences } from '@lib/filters'
import { clearMyLocation, locateMe } from '@lib/location'
import { forgetExtras } from '@lib/member'
import { ageFromDate, GENDERS, MAX_PREF_AGE, MIN_AGE, PHOTO_BOOK_MAX, type Gender } from '@lib/options'
import { addBookPhoto, removeBookPhoto, uploadPhoto, usePhotoUrl } from '@lib/photo'
import { saveAboutMe, saveBasics } from '@lib/profile'
import { rules } from '@lib/rules'
import { useChecks } from '@lib/useChecks'
import { birthDate, checkBirthDate, checkChosen, checkName } from '@lib/validation'
import { colors, fonts, radius, space } from '../../theme'
import { ActionBar, CityPicker, DateField, RadioList, TextArea } from '../../ui/forms'
import { Button, Card, Field, s as kit } from '../../ui/kit'
import { pickPhoto, type PickedPhoto } from '../../ui/photo'
import { useStepSubmit, type StepProps } from '@web/routes/onboarding/shared'

const yearsAgo = (n: number) => {
  const d = new Date()
  return `${d.getFullYear() - n}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function BasicsStep({ userId, data, onDone }: StepProps) {
  const p = data.profile
  const [name, setName] = useDraft('basics.name', p.display_name ?? '')
  const [dob, setDob] = useDraft('basics.dob', p.birth_date ?? '')
  const [gender, setGender] = useDraft<Gender | null>('basics.gender', p.gender ?? null)
  const [city, setCity] = useDraft<City | null>('basics.city', p.home_city)
  const [locating, setLocating] = useState(false)
  const [located, setLocated] = useState(false)
  const [locateError, setLocateError] = useState<string | null>(null)
  const [photo, setPhoto] = useState<PickedPhoto | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const saved = usePhotoUrl(p.photo_path)
  const [headline, setHeadline] = useDraft('basics.headline', p.headline ?? '')
  const [bio, setBio] = useDraft('basics.bio', p.bio ?? '')

  const [y, m, d] = dob ? [dob.slice(0, 4), String(Number(dob.slice(5, 7))), String(Number(dob.slice(8, 10)))] : ['', '', '']
  const errors = {
    name: checkName(name),
    birthDate: checkBirthDate(d, m, y),
    gender: checkChosen('your gender')(gender ? [gender] : []),
    city: city ? null : 'Please choose your home city from the list.',
  }
  const { shown, touch, validateAll } = useChecks(errors)

  // Until they choose in Filters, they see people around their own age (round 6 testers).
  const prefs = data.preferences
  const agesSet = prefs.age_min !== MIN_AGE || prefs.age_max < MAX_PREF_AGE
  const date = birthDate(d, m, y)
  const myAge = date ? ageFromDate(date) : null
  const ages: [number, number] =
    !agesSet && myAge !== null && myAge >= MIN_AGE
      ? [Math.max(MIN_AGE, myAge - rules.age.suggestedSpread), Math.min(MAX_PREF_AGE, myAge + rules.age.suggestedSpread)]
      : [prefs.age_min, Math.min(prefs.age_max, MAX_PREF_AGE)]

  async function locate() {
    setLocating(true)
    setLocateError(null)
    try {
      setCity(await locateMe())
      setLocated(true)
    } catch (e) {
      setLocateError(messageOf(e))
    } finally {
      setLocating(false)
    }
  }

  async function choosePhoto() {
    setPhotoError(null)
    try {
      const picked = await pickPhoto()
      if (picked) setPhoto(picked)
    } catch (e) {
      setPhotoError(messageOf(e))
    }
  }

  const { busy, error, submit } = useStepSubmit(async () => {
    // A town typed in by hand replaces any exact spot saved before.
    if (!located && city!.id !== p.home_city?.id) await clearMyLocation(userId)
    await saveBasics(userId, { display_name: name.trim(), birth_date: date, gender: gender!, home_city_id: city!.id })
    await saveMeetPreferences(userId, { genders: prefs.genders, age_min: ages[0], age_max: ages[1], max_distance_km: prefs.max_distance_km })
    if (photo) await uploadPhoto(userId, photo.data, p.photo_path)
    if (p.onboarded_at) await saveAboutMe(userId, { headline: headline.trim() || null, bio: bio.trim() || null })
    clearDrafts('basics.')
  }, onDone)

  const preview = photo?.uri ?? saved
  return (
    <View style={{ gap: space[4] }}>
      <Card style={{ gap: space[5] }}>
        <Field
          label="First name"
          autoComplete="given-name"
          textContentType="givenName"
          maxLength={rules.profile.nameMax + 1}
          value={name}
          onChangeText={setName}
          onBlur={() => touch('name')}
          error={shown('name')}
        />
        <DateField
          label="Date of birth"
          hint={`You must be ${MIN_AGE} or over.`}
          placeholder="Choose your date of birth"
          value={dob}
          onChange={(v) => {
            setDob(v)
            touch('birthDate')
          }}
          max={yearsAgo(MIN_AGE)}
          min="1900-01-01"
          start={yearsAgo(35)}
          error={shown('birthDate')}
        />
        <RadioList
          legend="Gender"
          options={GENDERS}
          value={gender}
          onChange={(g) => {
            setGender(g)
            touch('gender')
          }}
          error={shown('gender')}
        />
        <View style={{ flexDirection: 'row', gap: space[3], backgroundColor: colors.paperTint, borderRadius: radius.md, padding: space[3] }}>
          <SlidersHorizontal size={20} color={colors.inkSoft} />
          <Text style={[kit.hint, { flex: 1, color: colors.inkSoft }]}>
            Prefer to meet only women, or people near your age? Choose who you see any time in <Text style={kit.strong}>Filters</Text>.
          </Text>
        </View>
        <View style={{ gap: space[1] }}>
          <CityPicker
            label="Home city"
            value={city}
            onChange={(c) => {
              setCity(c)
              setLocated(false)
              if (c) touch('city')
            }}
            error={shown('city')}
          />
          <Button
            kind="link"
            title={locating ? 'Finding you…' : 'Use my location'}
            icon={<LocateFixed size={18} color={colors.accent} />}
            disabled={locating}
            onPress={() => void locate()}
            style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 6 }}
          />
          {located && city && <Text style={kit.hint}>We’ve set your home to {cityLabel(city)}. Not quite right? Type your town above instead.</Text>}
          {!!locateError && <Text style={kit.fieldError}>{locateError}</Text>}
        </View>

        <View style={{ gap: space[2] }}>
          <Text style={kit.fieldLabel}>{preview ? 'Your photo' : 'Add a photo'}</Text>
          <View style={{ flexDirection: 'row', gap: space[4], alignItems: 'center' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={preview ? 'Change photo' : 'Add photo'}
              onPress={() => void choosePhoto()}
              style={{
                width: 96,
                height: 128,
                borderRadius: radius.md,
                backgroundColor: colors.paperTint,
                borderWidth: 1.5,
                borderStyle: preview ? 'solid' : 'dashed',
                borderColor: colors.line,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {preview ? <Image source={{ uri: preview }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <Camera size={26} color={colors.accent} />}
            </Pressable>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[kit.hint, kit.strong]}>For a great first impression:</Text>
              {['Just you', 'Face clearly visible', 'Recent', 'Good light'].map((t) => (
                <View key={t} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Check size={15} color={colors.success} strokeWidth={2.6} />
                  <Text style={kit.hint}>{t}</Text>
                </View>
              ))}
              {preview && <Button kind="link" title="Change photo" onPress={() => void choosePhoto()} style={{ alignItems: 'flex-start', paddingHorizontal: 0 }} />}
            </View>
          </View>
          <Text style={kit.hint}>You’ll need a photo to connect with people.</Text>
          {!!photoError && <Text style={kit.fieldError}>{photoError}</Text>}
        </View>

        {p.onboarded_at && data.more && <PhotoBook userId={userId} start={data.more.photo_book} />}
        {p.onboarded_at && (
          <>
            <Field
              label="You in one line (optional)"
              hint="Shown under your name on your card"
              maxLength={rules.profile.headlineMax}
              placeholder="For example, happiest with a map and a good coffee."
              value={headline}
              onChangeText={setHeadline}
            />
            <TextArea
              label="A few words about you (optional)"
              maxLength={rules.profile.bioMax}
              placeholder="For example, happiest exploring a new city on foot, with a long lunch at the end."
              value={bio}
              onChangeText={setBio}
            />
          </>
        )}
      </Card>
      <ActionBar
        title={p.onboarded_at ? 'Save' : 'Continue'}
        busy={busy}
        error={error}
        onPress={() => {
          if (validateAll()) void submit()
        }}
      />
    </View>
  )
}

/** Up to PHOTO_BOOK_MAX more photos, of them or their trips. Each one saves as soon as it's added. */
function PhotoBook({ userId, start }: { userId: string; start: string[] }) {
  const [book, setBook] = useState(start)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function add() {
    setError(null)
    try {
      const picked = await pickPhoto(false)
      if (!picked) return
      setBusy(true)
      setBook(await addBookPhoto(userId, picked.data, book))
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
      forgetExtras(userId)
    }
  }

  function remove(path: string) {
    Alert.alert('Remove this photo?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove photo',
        style: 'destructive',
        onPress: async () => {
          setError(null)
          try {
            setBook(await removeBookPhoto(userId, path, book))
            forgetExtras(userId)
          } catch (e) {
            setError(messageOf(e))
          }
        },
      },
    ])
  }

  return (
    <View style={{ gap: space[2] }}>
      <Text style={kit.fieldLabel}>Photo book (optional)</Text>
      <Text style={kit.hint}>Add up to {PHOTO_BOOK_MAX} more photos, of you or your trips.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {book.map((path, i) => (
          <View key={path}>
            <BookThumb path={path} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove photo ${i + 1}`}
              hitSlop={8}
              onPress={() => remove(path)}
              style={{ position: 'absolute', top: 4, right: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={15} color="#fff" />
            </Pressable>
          </View>
        ))}
        {book.length < PHOTO_BOOK_MAX && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => void add()}
            style={{ width: 96, height: 96, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line, alignItems: 'center', justifyContent: 'center', gap: 2 }}
          >
            <Text style={{ fontSize: 24, color: colors.accent }}>+</Text>
            <Text style={[kit.hint, { fontFamily: fonts.semibold, color: colors.accent }]}>{busy ? 'Adding…' : 'Add photo'}</Text>
          </Pressable>
        )}
      </View>
      {!!error && <Text style={kit.fieldError}>{error}</Text>}
    </View>
  )
}

function BookThumb({ path }: { path: string }) {
  const url = usePhotoUrl(path)
  return <Image source={url ? { uri: url } : undefined} style={{ width: 96, height: 96, borderRadius: radius.md, backgroundColor: colors.photoA }} contentFit="cover" />
}
