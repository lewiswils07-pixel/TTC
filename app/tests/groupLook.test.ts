import { describe, expect, it } from 'vitest'
import { groupCount, interestArt } from '../src/lib/groupLook'
import { doneText } from '../src/lib/strength'
import { fillColumns } from '../src/lib/options'

describe('group tiles', () => {
  it('picks a picture that fits the interest', () => {
    expect(interestArt('Castles').icon).toBe('castle')
    expect(interestArt('Art galleries').icon).toBe('palette')
    expect(interestArt('Fine dining').icon).toBe('utensils')
    expect(interestArt('Kayaking').icon).toBe('waves')
    expect(interestArt('Something new').icon).toBe('sparkles')
    expect(interestArt('Castles')).toEqual(interestArt('Castles'))
  })
  it('says how many in one short line', () => {
    expect(groupCount({ kind: 'interest', members: 3, fans: 9 })).toBe('3 in the group')
    expect(groupCount({ kind: 'place', members: 0, fans: 24 })).toBe('24 going')
    expect(groupCount({ kind: 'interest', members: 0, fans: 4 })).toBe('4 into this')
    expect(groupCount({ kind: 'interest', members: 0, fans: 1 })).toBe('New group')
  })
})

describe('profile and filters', () => {
  it('lists finished steps as one sentence', () => {
    expect(doneText(['Add a photo'])).toBe('Done: add a photo')
    expect(doneText(['Write a few words about you', 'Say how you travel', 'Add a trip'])).toBe('Done: write a few words about you, say how you travel and add a trip')
  })
  it('fills filter rows evenly', () => {
    expect([2, 3, 4, 5, 6].map(fillColumns)).toEqual([2, 3, 2, 3, 3])
  })
})
