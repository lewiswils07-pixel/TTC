// The building blocks every screen uses, matching the web app's look: cream paper, white cards,
// burgundy buttons, Newsreader headings and Figtree text.
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native'
import { usePhotoUrl } from '@lib/photo'
import { colors, fonts, radius, shadow, space } from '../theme'

/** A light tap the member can feel. */
export const tap = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text accessibilityRole="header" style={[s.h1, style]}>
      {children}
    </Text>
  )
}

export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text accessibilityRole="header" style={[s.h2, style]}>
      {children}
    </Text>
  )
}

/** A small bold label above a list, like "Your account". */
export function Label({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={s.label}>
      {children}
    </Text>
  )
}

export function P({ children, style, muted, numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; muted?: boolean; numberOfLines?: number }) {
  return (
    <Text style={[s.p, muted && s.muted, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  )
}

export function Strong({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.strong, style]}>{children}</Text>
}

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string
  kind?: 'primary' | 'secondary' | 'link' | 'danger'
  busy?: boolean
  icon?: ReactNode
  style?: StyleProp<ViewStyle>
  /** Shrinks to fit, for buttons side by side. */
  flex?: boolean
}

export function Button({ title, kind = 'primary', busy, disabled, icon, style, flex, onPress, ...rest }: ButtonProps) {
  const off = disabled || busy
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={(e) => {
        if (kind === 'primary') tap()
        onPress?.(e)
      }}
      style={({ pressed }) => [
        kind === 'link' ? s.link : [s.btn, kind === 'primary' ? s.primary : kind === 'danger' ? s.danger : s.secondary],
        flex && { flex: 1 },
        pressed && { opacity: 0.75 },
        off && { opacity: 0.5 },
        style,
      ]}
      {...rest}
    >
      {busy && kind !== 'link' ? <ActivityIndicator color={kind === 'primary' ? colors.onAccent : colors.ink} /> : icon}
      <Text style={kind === 'link' ? s.linkText : [s.btnText, { color: kind === 'primary' ? colors.onAccent : kind === 'danger' ? colors.danger : colors.ink }]}>{title}</Text>
    </Pressable>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>
}

/** A scrolling page on cream paper. The tab bar and the phone's edges are allowed for. */
export function Page({ children, style, refreshing }: { children: ReactNode; style?: StyleProp<ViewStyle>; refreshing?: ReactNode }) {
  return (
    <ScrollView
      style={s.page}
      contentContainerStyle={[s.pageInner, style]}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshing as never}
    >
      {children}
    </ScrollView>
  )
}

export function Notice({ text, kind = 'error' }: { text: string | null | undefined; kind?: 'error' | 'success' | 'info' }) {
  if (!text) return null
  return (
    <View accessibilityLiveRegion="polite" style={[s.notice, kind === 'error' ? s.noticeError : kind === 'success' ? s.noticeSuccess : s.noticeInfo]}>
      <Text style={[s.p, { color: kind === 'error' ? colors.danger : colors.ink }]}>{text}</Text>
    </View>
  )
}

export function Loading({ label }: { label: string }) {
  return (
    <View style={s.loading} accessibilityLabel={label}>
      <ActivityIndicator color={colors.accent} />
      <P muted>{label}</P>
    </View>
  )
}

type FieldProps = TextInputProps & { label: string; hint?: string; error?: string | null }

export function Field({ label, hint, error, style, ...input }: FieldProps) {
  return (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} style={[s.input, !!error && { borderColor: colors.danger }, style]} accessibilityLabel={label} accessibilityHint={hint} {...input} />
      {hint && !error && <Text style={s.hint}>{hint}</Text>}
      {!!error && <Text style={s.fieldError}>{error}</Text>}
    </View>
  )
}

const HUES = ['#C98B6B', '#8E6B9E', '#5E8C7B', '#B5874A', '#6B7FA8', '#A35D6A']
const hueOf = (name: string) => HUES[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % HUES.length]

/** A member's photo, or their first letter on a warm colour when they haven't added one. */
export function Avatar({ name, path, size = 52, rounded = 14 }: { name: string; path: string | null; size?: number; rounded?: number }) {
  const url = usePhotoUrl(path)
  if (url)
    return (
      <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: rounded, backgroundColor: colors.photoA }} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
    )
  return (
    <View style={{ width: size, height: size, borderRadius: rounded, backgroundColor: hueOf(name), alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#FFF', fontFamily: fonts.serif, fontSize: size * 0.45 }}>{name.slice(0, 1).toUpperCase()}</Text>
    </View>
  )
}

export function Badge({ text, gold, icon }: { text: string; gold?: boolean; icon?: ReactNode }) {
  return (
    <View style={[s.badge, gold && { backgroundColor: colors.goldTint }]}>
      {icon}
      <Text style={s.badgeText}>{text}</Text>
    </View>
  )
}

/** A tappable row in a white list card, like Settings on iPhone. */
export function Row({ title, detail, icon, onPress, danger, last }: { title: string; detail?: string; icon?: ReactNode; onPress: () => void; danger?: boolean; last?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.row, !last && s.rowLine, pressed && { backgroundColor: colors.paperTint }]}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={[s.rowTitle, danger && { color: colors.danger }]}>{title}</Text>
        {detail && <Text style={s.hint}>{detail}</Text>}
      </View>
      <Text style={s.chevron} accessibilityElementsHidden>
        ›
      </Text>
    </Pressable>
  )
}

export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', gap: space[3], paddingVertical: space[6] }}>
      <H2 style={{ textAlign: 'center', fontSize: 22 }}>{title}</H2>
      <P muted style={{ textAlign: 'center' }}>
        {text}
      </P>
      {children}
    </Card>
  )
}

/** A small empty section inside a screen: a dashed box with a quiet icon. Whole empty screens use Empty (designers, 26 Dec). */
export function EmptyNote({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[3],
        padding: space[4],
        borderRadius: 16,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: colors.brandGold,
      }}
    >
      {icon && <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.paperTint, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>}
      <Text style={[s.p, s.muted, { flex: 1 }]}>{children}</Text>
    </View>
  )
}

export const s = StyleSheet.create({
  h1: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 34, color: colors.ink, letterSpacing: -0.3 },
  h2: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 28, color: colors.ink },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.muted, marginTop: space[4], marginBottom: -space[1], marginLeft: space[1] },
  p: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.ink },
  strong: { fontFamily: fonts.bold, color: colors.ink },
  muted: { color: colors.muted },
  hint: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.muted },
  btn: { minHeight: 52, borderRadius: radius.md, paddingHorizontal: space[5], flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], borderWidth: 1 },
  primary: { backgroundColor: colors.accent, borderColor: colors.accent, shadowColor: colors.accentDeep, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
  secondary: { backgroundColor: 'transparent', borderColor: colors.edge },
  danger: { backgroundColor: 'transparent', borderColor: colors.danger },
  btnText: { fontFamily: fonts.semibold, fontSize: 17 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[2] },
  linkText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.accent, textDecorationLine: 'underline' },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: space[4], borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, ...shadow },
  page: { flex: 1, backgroundColor: colors.paper },
  pageInner: { padding: space[4], paddingBottom: space[7] * 2, gap: space[4] },
  notice: { borderRadius: radius.md, padding: space[3], borderWidth: 1 },
  noticeError: { backgroundColor: '#FBEAEA', borderColor: '#E8B8BE' },
  noticeSuccess: { backgroundColor: '#E7F3EC', borderColor: '#B9DCC7' },
  noticeInfo: { backgroundColor: colors.goldTint, borderColor: colors.line },
  loading: { alignItems: 'center', justifyContent: 'center', gap: space[3], paddingVertical: space[7] },
  field: { gap: space[2] },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  input: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: space[4],
    fontFamily: fonts.body,
    fontSize: 17,
    color: colors.ink,
  },
  fieldError: { fontFamily: fonts.semibold, fontSize: 15, color: colors.danger },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.sm, backgroundColor: colors.paperTint, alignSelf: 'flex-start' },
  badgeText: { fontFamily: fonts.bold, fontSize: 14, color: colors.inkSoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 14, paddingHorizontal: space[4], minHeight: 52 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  rowTitle: { fontFamily: fonts.medium, fontSize: 17, color: colors.ink },
  chevron: { fontSize: 24, color: colors.muted, marginTop: -2 },
})
