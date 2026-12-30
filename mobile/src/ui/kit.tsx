// The building blocks every screen uses, matching the web app's look: cream paper, white cards,
// burgundy buttons, Newsreader headings and Figtree text.
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native'
import { usePhotoUrl } from '@lib/photo'
import { colors, fonts, radius, shadow, space } from '../theme'
import { Monogram } from './logo'

/** A light tap the member can feel. */
export const tap = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text accessibilityRole="header" style={[s.h1, style]}>
      {children}
    </Text>
  )
}

/** The page's own title, as on the web app ("Chats", "Your profile"), for tab screens without a top bar. */
export function PageTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3], marginTop: space[2] }}>
      <H1>{children}</H1>
      {right}
    </View>
  )
}

/** Two or three page-level tabs at the top of a screen, like the web app's SubNav ("Connections", "Groups", "Requests"). */
export function SubNav<T extends string>({ items, current, onPick }: { items: { key: T; label: string; count?: number }[]; current: T; onPick: (key: T) => void }) {
  return (
    <View accessibilityRole="tablist" style={s.subnav}>
      {items.map((item) => {
        const on = item.key === current
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (on) return
              tap()
              onPick(item.key)
            }}
            style={[s.subnavItem, on && s.subnavOn]}
          >
            <Text style={[s.subnavText, on && { color: colors.accent }]} numberOfLines={1}>
              {item.label}
            </Text>
            {!!item.count && (
              <View style={s.subnavCount}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.onAccent }}>{item.count > 9 ? '9+' : item.count}</Text>
              </View>
            )}
          </Pressable>
        )
      })}
    </View>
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
  /** link is underlined, as in a sentence; plain is a bold burgundy action with no line, like "See all" or "+ Add a trip". */
  kind?: 'primary' | 'secondary' | 'link' | 'plain' | 'danger'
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
        kind === 'link' || kind === 'plain' ? s.link : [s.btn, kind === 'primary' ? s.primary : kind === 'danger' ? s.danger : s.secondary],
        flex && { flex: 1 },
        pressed && { opacity: 0.75 },
        off && { opacity: 0.5 },
        style,
      ]}
      {...rest}
    >
      {busy && kind !== 'link' && kind !== 'plain' ? <ActivityIndicator color={kind === 'primary' ? colors.onAccent : colors.ink} /> : icon}
      <Text
        style={
          kind === 'link' ? s.linkText : kind === 'plain' ? [s.linkText, s.plainText] : [s.btnText, { color: kind === 'primary' ? colors.onAccent : kind === 'danger' ? colors.danger : colors.ink }]
        }
      >
        {title}
      </Text>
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

/** Nothing here yet: the SC monogram in a circle, a title, one line and what to do next, as the web app's EmptyState. */
export function Empty({ title, text, icon, children }: { title: string; text: string; icon?: ReactNode; children?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: space[3], paddingVertical: space[4] }}>
      <View style={s.emptyArt}>
        <Monogram size={64} />
        {icon && <View style={s.emptyBadge}>{icon}</View>}
      </View>
      <H2 style={{ textAlign: 'center', fontSize: 26, lineHeight: 30 }}>{title}</H2>
      <P muted style={{ textAlign: 'center' }}>
        {text}
      </P>
      {children && <View style={{ alignSelf: 'stretch', gap: space[3], marginTop: space[1] }}>{children}</View>}
    </View>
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
  // Small capitals over a list, like the web app's .list-label ("YOUR ACCOUNT").
  label: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.inkSoft, marginTop: space[4], marginBottom: -space[1], marginLeft: space[1] },
  p: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.ink },
  strong: { fontFamily: fonts.bold, color: colors.ink },
  muted: { color: colors.muted },
  hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.muted },
  btn: { minHeight: 52, borderRadius: radius.md, paddingHorizontal: space[5], flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], borderWidth: 1 },
  primary: { backgroundColor: colors.accent, borderColor: colors.accent, shadowColor: colors.accentDeep, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
  secondary: { backgroundColor: 'transparent', borderColor: colors.edge },
  danger: { backgroundColor: 'transparent', borderColor: colors.danger },
  btnText: { fontFamily: fonts.semibold, fontSize: 16 },
  // A link with an icon keeps the icon beside the words ("+ Add a trip"), not above them.
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: space[2] },
  linkText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.accent, textDecorationLine: 'underline' },
  plainText: { fontFamily: fonts.bold, textDecorationLine: 'none' },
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
  rowTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  chevron: { fontSize: 24, color: colors.muted, marginTop: -2 },
  emptyArt: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.gold,
    borderWidth: 2,
    borderColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subnav: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: radius.md, backgroundColor: colors.paperTint },
  subnavItem: { flex: 1, minHeight: 40, borderRadius: radius.md - 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6 },
  subnavOn: { backgroundColor: colors.card, shadowColor: '#241F1E', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  subnavText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.inkSoft },
  subnavCount: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
})
