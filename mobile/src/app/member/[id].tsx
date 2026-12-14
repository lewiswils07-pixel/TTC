// A connection's full profile: how they travel and what they love first, then their own words.
// The iPhone version of the web app's MemberProfile (../app/src/routes/MemberProfile.tsx).
import { Image } from 'expo-image'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { BadgeCheck, Ellipsis, MessageCircle, UsersRound } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { myConversations } from '@lib/chat'
import { messageOf } from '@lib/errors'
import { homeLabel } from '@lib/matching'
import { loadExtras, loadMemberProfile, type MemberExtras, type MemberProfile } from '@lib/member'
import { DIETS, STYLE_QUESTIONS, ageLabel, labelFor } from '@lib/options'
import { usePhotoUrl } from '@lib/photo'
import { useSession } from '@lib/session-context'
import { useMyProfile } from '@lib/useMyProfile'
import { verifiedIds } from '@lib/verify'
import { Badge, Button, Card, Empty, H1, H2, Loading, Notice, P, Page, s as kit } from '../../ui/kit'
import { CardBack, ProfileExtras } from '../../ui/extras'
import { onBlocked, safetyMenu } from '../../ui/safety'
import { colors, fonts, radius, space } from '../../theme'

export default function MemberPage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { session } = useSession()
  const mine = useMyProfile(session!.user.id).data
  const [member, setMember] = useState<MemberProfile | null | undefined>(undefined)
  const [extras, setExtras] = useState<MemberExtras | null>(null)
  const [chatId, setChatId] = useState<number | null>(null)
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadMemberProfile(id).then(setMember, (e) => setError(messageOf(e)))
    void loadExtras(id).then(setExtras)
    verifiedIds([id]).then(
      (ids) => setVerified(ids.has(id)),
      () => undefined,
    )
    myConversations().then(
      (list) => setChatId((list ?? []).find((c) => c.kind === 'direct' && c.profile_id === id)?.id ?? null),
      () => undefined,
    )
  }, [id])
  useEffect(() => onBlocked((blocked) => blocked === id && router.back()), [id])

  const name = member?.display_name ?? ''
  const header = (
    <Stack.Screen
      options={{
        title: name,
        headerRight: member
          ? () => (
              <Pressable accessibilityRole="button" accessibilityLabel={`Block or report ${name}`} hitSlop={10} onPress={() => safetyMenu(id, name)}>
                <Ellipsis size={22} color={colors.inkSoft} />
              </Pressable>
            )
          : undefined,
      }}
    />
  )

  if (error)
    return (
      <Page>
        {header}
        <Notice text={error} />
      </Page>
    )
  if (member === undefined) return <Loading label="Loading their profile…" />
  if (member === null)
    return (
      <Page>
        {header}
        <Empty title="Profile not available" text="You can see someone’s full profile once you’re connected or in the same group.">
          <Button title="Go to Chats" onPress={() => router.navigate('/chats')} />
        </Empty>
      </Page>
    )

  const home = homeLabel(member)
  const myIds = new Set(mine?.interestIds ?? [])
  const shared = member.interests.filter((i) => myIds.has(i.id)).length
  const answers: Record<string, string | null | undefined> = {
    pace: member.pace,
    budget: member.budget,
    travel_style: member.travel_style,
    moving: extras?.moving,
    travel_often: extras?.travel_often,
    booking: extras?.booking,
    group_size: extras?.group_size,
  }
  const travel = STYLE_QUESTIONS.map((q) => [q.label, labelFor(q.options, answers[q.key] ?? null)]).filter(([, v]) => v !== 'Not set')
  const diet = member.diet.map((d) => labelFor(DIETS, d))

  return (
    <Page>
      {header}
      <View style={{ alignItems: 'center', gap: space[2] }}>
        <BigPhoto name={name} path={member.photo_path} />
        <H1 style={{ textAlign: 'center' }}>
          {name}
          {member.birth_year ? `, ${ageLabel(member.birth_year)}` : ''}
        </H1>
        {home && <P muted>{home}</P>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2], justifyContent: 'center' }}>
          {verified && <Badge text="Verified" icon={<BadgeCheck size={15} color={colors.inkSoft} />} />}
          {member.connected_at && <Badge gold text={`Connected since ${new Date(member.connected_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`} />}
        </View>
        {extras?.headline && <P style={{ fontFamily: fonts.serif, fontSize: 20, textAlign: 'center' }}>“{extras.headline}”</P>}
      </View>

      {member.travelling_with && (
        <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
          <UsersRound size={20} color={colors.inkSoft} />
          <P style={{ flex: 1 }}>Travels with: {member.travelling_with}</P>
        </View>
      )}

      {member.interests.length > 0 && (
        <Card style={{ gap: space[3] }}>
          <H2>Interests</H2>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            {member.interests.map((i) => {
              const ours = myIds.has(i.id)
              return (
                <View
                  key={i.id}
                  accessibilityLabel={ours ? `${i.label} (you share this)` : i.label}
                  style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: ours ? colors.goldTint : colors.paperTint }}
                >
                  <Text style={[kit.hint, { color: colors.ink }]}>{i.label}</Text>
                </View>
              )
            })}
          </View>
          {shared > 0 && <Text style={kit.hint}>Gold ones you share</Text>}
        </Card>
      )}

      {(travel.length > 0 || diet.length > 0) && (
        <Card style={{ gap: space[3] }}>
          <H2>How {name} travels</H2>
          {[...travel, ...(diet.length > 0 ? [['Food', diet.join(', ')]] : [])].map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3] }}>
              <Text style={kit.hint}>{k}</Text>
              <Text style={[kit.p, { flexShrink: 1, textAlign: 'right' }]}>{v}</Text>
            </View>
          ))}
        </Card>
      )}

      {member.bio && (
        <Card style={{ gap: space[3] }}>
          <H2>About {name}</H2>
          <P>{member.bio}</P>
        </Card>
      )}

      <Card style={{ gap: space[3] }}>
        <H2>In their own words</H2>
        <CardBack name={name} answers={member.card_answers} />
      </Card>

      {extras && (extras.photo_book.length > 0 || Object.keys(extras.holiday_prefs ?? {}).length > 0) && (
        <Card style={{ gap: space[3] }}>
          <ProfileExtras extras={extras} name={name} />
        </Card>
      )}

      {chatId && (
        <View style={{ gap: space[2] }}>
          <Button title={`Message ${name}`} icon={<MessageCircle size={20} color="#FFF" />} onPress={() => router.navigate(`/chats/${chatId}`)} />
          <Button kind="link" title="Plan a trip together" onPress={() => router.navigate(`/chats/plan-together/${member.profile_id}`)} />
        </View>
      )}
    </Page>
  )
}

/** Their photo, large and rounded, or a warm colour with their initial. */
function BigPhoto({ name, path }: { name: string; path: string | null }) {
  const url = usePhotoUrl(path)
  return (
    <View style={{ width: 160, height: 200, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.photoA, alignItems: 'center', justifyContent: 'center' }}>
      {url ? (
        <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
      ) : (
        <Text style={{ fontFamily: fonts.serif, fontSize: 56, color: '#FFF' }}>{name.slice(0, 1).toUpperCase()}</Text>
      )}
    </View>
  )
}
