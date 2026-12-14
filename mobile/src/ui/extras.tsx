// The extra parts of a member's card: photo book, holiday preferences and the back of the card.
// Same wording as the web app's ProfileExtras and CardBack.
import { Image } from 'expo-image'
import { X } from 'lucide-react-native'
import { useState } from 'react'
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { questionText, type CardAnswer } from '@lib/card'
import type { MemberExtras } from '@lib/member'
import { HOLIDAY_QUESTIONS, type HolidayPrefs } from '@lib/options'
import { usePhotoUrl } from '@lib/photo'
import { colors, fonts, radius, space } from '../theme'
import { P, s as kit } from './kit'

/** Holiday preferences as small labelled chips. */
export function HolidayChips({ prefs }: { prefs: HolidayPrefs }) {
  const answered = HOLIDAY_QUESTIONS.flatMap((q) => {
    const answers = q.options.filter((o) => prefs[q.key]?.includes(o.value)).map((o) => o.label)
    return answers.length ? [{ key: q.key, label: q.label, answer: answers.join(', ') }] : []
  })
  if (!answered.length) return null
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
      {answered.map((a) => (
        <View key={a.key} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.paperTint }}>
          <Text style={[kit.hint, { color: colors.ink }]}>
            <Text style={{ fontFamily: fonts.semibold, color: colors.muted }}>{a.label}</Text> {a.answer}
          </Text>
        </View>
      ))}
    </View>
  )
}

/** Twin-room sharing on cards. "Own room" isn't shown. */
const ROOM_LINE: Record<string, string> = { share: 'Happy to share a twin room', unsure: 'Might share a twin room' }

/** Twin-room sharing, photo book and holiday preferences. */
export function ProfileExtras({ extras, name }: { extras: Pick<MemberExtras, 'photo_book' | 'holiday_prefs'> & { room_sharing?: string | null }; name: string }) {
  const room = ROOM_LINE[extras.room_sharing ?? '']
  return (
    <>
      {room && <P>{room}</P>}
      {extras.photo_book.length > 0 && (
        <View style={{ gap: space[2] }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.muted }}>Photo book</Text>
          <PhotoBookStrip paths={extras.photo_book} name={name} />
        </View>
      )}
      {extras.holiday_prefs && Object.keys(extras.holiday_prefs).length > 0 && (
        <View style={{ gap: space[2] }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.muted }}>Holiday preferences</Text>
          <HolidayChips prefs={extras.holiday_prefs} />
        </View>
      )}
    </>
  )
}

/** A row of photo book pictures; tap one to see them large. */
export function PhotoBookStrip({ paths, name }: { paths: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2] }}>
        {paths.map((path, i) => (
          <Pressable key={path} accessibilityRole="button" accessibilityLabel={`Open ${name}’s photo ${i + 1} of ${paths.length}`} onPress={() => setOpen(i)}>
            <BookPhoto path={path} size={96} />
          </Pressable>
        ))}
      </ScrollView>
      <Modal visible={open !== null} animationType="fade" presentationStyle="overFullScreen" transparent onRequestClose={() => setOpen(null)}>
        {open !== null && <PhotoViewer paths={paths} start={open} name={name} onClose={() => setOpen(null)} />}
      </Modal>
    </>
  )
}

function BookPhoto({ path, size }: { path: string; size?: number }) {
  const url = usePhotoUrl(path)
  return (
    <Image
      source={url ? { uri: url } : undefined}
      style={size ? { width: size, height: size, borderRadius: radius.md, backgroundColor: colors.photoA } : { flex: 1 }}
      contentFit={size ? 'cover' : 'contain'}
    />
  )
}

function PhotoViewer({ paths, start, name, onClose }: { paths: string[]; start: number; name: string; onClose: () => void }) {
  const { width } = useWindowDimensions()
  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.94)' }}>
      <SafeAreaView style={{ flex: 1 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={12} style={{ alignSelf: 'flex-end', padding: space[4] }}>
          <X size={28} color="#fff" />
        </Pressable>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentOffset={{ x: start * width, y: 0 }} accessibilityLabel={`${name}’s photo book`}>
          {paths.map((path, i) => (
            <View key={path} style={{ width, flex: 1, paddingBottom: space[6] }}>
              <BookPhoto path={path} />
              <Text style={{ textAlign: 'center', color: '#fff', fontFamily: fonts.medium, marginTop: space[2] }}>
                {i + 1} of {paths.length}
              </Text>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </View>
  )
}

/** The back of a member's card: their chosen questions and answers. */
export function CardBack({ name, answers, mine = false }: { name: string; answers: CardAnswer[]; mine?: boolean }) {
  if (answers.length === 0) return <P muted>{mine ? 'You haven’t filled in the back of your card yet.' : `${name} hasn’t filled in the back of their card yet.`}</P>
  return (
    <View style={{ gap: space[3] }}>
      {answers.map((x) => (
        <View key={x.q} style={{ gap: 2 }}>
          <Text style={kit.hint}>{questionText(x.q)}</Text>
          <P>{x.a}</P>
        </View>
      ))}
    </View>
  )
}
