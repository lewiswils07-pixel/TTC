// The meeting-up guide, linked from every chat. Same tips as the web app (../app/src/lib/safetyGuide.ts).
import { router } from 'expo-router'
import { ChevronRight } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { myConversations, type Conversation } from '@lib/chat'
import { MEETING_TIPS } from '@lib/safetyGuide'
import { EmergencyNumbers } from '../ui/emergency'
import { Avatar, Card, H1, H2, P, Page, s as kit } from '../ui/kit'
import { colors, fonts, radius, space } from '../theme'

export default function MeetingSafely() {
  return (
    <Page>
      <H1>Meeting up safely</H1>
      <P muted>Most members are exactly who they say they are. These habits keep it that way for everyone.</P>
      {MEETING_TIPS.map((t, i) => (
        <Card key={t.title} style={{ flexDirection: 'row', gap: space[3] }}>
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.accentTint, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: fonts.bold, color: colors.accent }}>{i + 1}</Text>
          </View>
          <View style={{ flex: 1, gap: space[1] }}>
            <Text style={[kit.strong, { fontSize: 17 }]}>{t.title}</Text>
            <P>{t.text}</P>
          </View>
        </Card>
      ))}
      <TellSomeone />
      <Card style={{ gap: space[2], backgroundColor: colors.goldTint }}>
        <Text style={[kit.strong, { fontSize: 17 }]}>If you need help now</Text>
        <EmergencyNumbers />
      </Card>
    </Page>
  )
}

/** "Tell someone you trust", started from here: pick who you're meeting. */
function TellSomeone() {
  const [people, setPeople] = useState<Conversation[] | null>(null)
  useEffect(() => {
    myConversations().then(
      (list) => setPeople((list ?? []).filter((c) => c.kind === 'direct' && c.can_message)),
      () => setPeople([]),
    )
  }, [])
  return (
    <Card style={{ gap: space[3] }}>
      <H2>Tell someone you trust</H2>
      <P muted>Before every meet-up, share where and when with someone you trust. Pick who you’re meeting to make a private link, and tap “I’m back safe” when you’re home.</P>
      {people !== null && people.length === 0 && <P muted>Once you’re connected with someone, you can start it here or from your chat with them.</P>}
      {people?.slice(0, 8).map((c) => (
        <Pressable
          key={c.id}
          accessibilityRole="button"
          onPress={() => router.navigate(`/chats/${c.id}/share`)}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: space[3],
            padding: space[2],
            borderRadius: radius.md,
            backgroundColor: pressed ? colors.paperTint : 'transparent',
          })}
        >
          <Avatar name={c.display_name} path={c.photo_path} size={40} rounded={10} />
          <Text style={[kit.rowTitle, { flex: 1 }]}>Meeting {c.display_name}</Text>
          <ChevronRight size={20} color={colors.muted} />
        </Pressable>
      ))}
    </Card>
  )
}
