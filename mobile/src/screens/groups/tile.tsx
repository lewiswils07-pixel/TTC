// A trip group's place photo with its letters, or a gold people icon for a group chat.
import { UsersRound } from 'lucide-react-native'
import { View } from 'react-native'
import { isTripGroup, type Group } from '@lib/groups'
import { colors, radius } from '../../theme'
import { CityPhoto } from '../../ui/cityphoto'

export function GroupTile({ group, size = 52 }: { group: Group; size?: number }) {
  return isTripGroup(group) ? (
    <CityPhoto city={group.city} country={group.country_code} width={120} code style={{ width: size, height: size, borderRadius: radius.md }} />
  ) : (
    <View style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' }}>
      <UsersRound size={24} color={colors.goldInk} />
    </View>
  )
}
