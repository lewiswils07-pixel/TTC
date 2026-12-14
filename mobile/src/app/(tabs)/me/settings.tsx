// Settings: your account, help and the small print, and sign out. Same lists as the web app's Settings.tsx.
// Deleting your account is under Account and data (Apple asks every app with accounts to offer it inside the app).
import { Stack } from 'expo-router'
import { Alert } from 'react-native'
import { signOut } from '@lib/auth'
import { Button, Card, Label, Page, Row } from '../../../ui/kit'
import { go } from '../../../ui/links'

type Item = { to: string; title: string; text?: string }

const YOU: Item[] = [
  { to: '/account', title: 'Account and data', text: 'Password, download your data, delete your account' },
  { to: '/settings/privacy', title: 'Privacy choices' },
  { to: '/filters', title: 'Filters', text: 'Who you see on Trips' },
  { to: '/requests#blocked', title: 'Blocked members' },
]
const HELP: Item[] = [{ to: '/help', title: 'Help and contact', text: 'Questions, and how to reach us' }]
const LEGAL: Item[] = [
  { to: '/community-rules', title: 'Community rules' },
  { to: '/terms', title: 'Terms' },
  { to: '/privacy', title: 'Privacy policy' },
]

export default function SettingsScreen() {
  function confirmSignOut() {
    Alert.alert('Sign out?', 'You can sign in again with your email and password, or an emailed code.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ])
  }
  return (
    <>
      <Stack.Screen options={{ title: 'Settings' }} />
      <Page>
        <List title="You" items={YOU} />
        <List title="Help" items={HELP} />
        <List title="Legal" items={LEGAL} />
        <Button kind="secondary" title="Sign out" onPress={confirmSignOut} />
      </Page>
    </>
  )
}

function List({ title, items }: { title: string; items: Item[] }) {
  return (
    <>
      <Label>{title}</Label>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {items.map((l, i) => (
          <Row key={l.to} title={l.title} detail={l.text} onPress={() => go(l.to)} last={i === items.length - 1} />
        ))}
      </Card>
    </>
  )
}
