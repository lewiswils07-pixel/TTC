// Block and report, from a person's ⋯ button. Apple asks every app where members meet to have both.
// Same wording as the web app (../app/src/components/SafetyBox.tsx).
import { router } from 'expo-router'
import { ActionSheetIOS, Alert } from 'react-native'
import { blockMember } from '@lib/safety'
import { messageOf } from '@lib/errors'

type Listener = (profileId: string, message: string) => void
const listeners = new Set<Listener>()

/** Screens that show members listen here, so a block anywhere takes that person away at once. */
export function onBlocked(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function announceBlocked(profileId: string, message: string): void {
  for (const l of listeners) l(profileId, message)
}

/** Report or Block this member. `messageId` reports one of their messages. */
export function safetyMenu(profileId: string, name: string, messageId?: number): void {
  ActionSheetIOS.showActionSheetWithOptions({ title: `Block or report ${name}`, options: [`Report ${name}`, `Block ${name}`, 'Cancel'], destructiveButtonIndex: 1, cancelButtonIndex: 2 }, (index) => {
    if (index === 0) router.push({ pathname: '/report', params: { id: profileId, name, ...(messageId ? { message: String(messageId) } : {}) } })
    if (index === 1) confirmBlock(profileId, name)
  })
}

function confirmBlock(profileId: string, name: string) {
  Alert.alert(`Block ${name}?`, `You won’t see each other anywhere, and any request or connection between you ends. ${name} isn’t told.`, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: `Block ${name}`,
      style: 'destructive',
      onPress: () =>
        blockMember(profileId).then(
          () => announceBlocked(profileId, `You blocked ${name}. You won’t see each other again.`),
          (e) => Alert.alert('We couldn’t block them just now', messageOf(e)),
        ),
    },
  ])
}
