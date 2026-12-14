// Who to call in an emergency, for the country the member lives in. Same wording as the web app's EmergencyNumbers.
import { Linking, Text } from 'react-native'
import { numbersFor, tel, useHomeCountry } from '@lib/safetyGuide'
import { P } from './kit'
import { colors, fonts } from '../theme'

function Call({ n }: { n: string }) {
  return (
    <Text
      accessibilityRole="link"
      accessibilityLabel={`Call ${n}`}
      style={{ color: colors.accent, fontFamily: fonts.bold, textDecorationLine: 'underline' }}
      onPress={() => void Linking.openURL(tel(n))}
    >
      {n}
    </Text>
  )
}

export function EmergencyNumbers() {
  const { local, europe } = numbersFor(useHomeCountry())
  return (
    <P>
      In an emergency, call{' '}
      {local ? (
        <>
          <Call n={local.emergency} />
          {local.emergency !== '112' && (
            <>
              {' '}
              where you live, or <Call n="112" /> anywhere in Europe
            </>
          )}
          .
        </>
      ) : europe ? (
        <>
          <Call n="112" />, anywhere in Europe.
        </>
      ) : (
        <>
          <Call n="112" /> anywhere in Europe, <Call n="999" /> in the UK or <Call n="911" /> in North America.
        </>
      )}
      {local?.talk && (
        <>
          {' '}
          {local.talk.text} <Call n={local.talk.number} />.
        </>
      )}
    </P>
  )
}
