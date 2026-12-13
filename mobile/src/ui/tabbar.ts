// Lets a screen hide the tab bar while it's open, like the chat screen in Messages.
import { useFocusEffect } from 'expo-router'
import { createContext, useCallback, useContext } from 'react'

export const TabBarContext = createContext<(hidden: boolean) => void>(() => undefined)

export function useHideTabBar(): void {
  const setHidden = useContext(TabBarContext)
  useFocusEffect(
    useCallback(() => {
      setHidden(true)
      return () => setHidden(false)
    }, [setHidden]),
  )
}
