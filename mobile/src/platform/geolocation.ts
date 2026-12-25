// The shared web code asks for the phone's position with navigator.geolocation ("Use my location").
// The phone app answers it with expo-location, asking the member's permission the first time.
import * as Location from 'expo-location'

type Success = (position: { coords: { latitude: number; longitude: number } }) => void
type Failure = (error: { code: number; PERMISSION_DENIED: number; message: string }) => void

const failure = (code: number, message: string) => ({ code, PERMISSION_DENIED: 1, message })

export function installGeolocation(): void {
  const geolocation = {
    getCurrentPosition(success: Success, fail?: Failure) {
      void (async () => {
        const { granted } = await Location.requestForegroundPermissionsAsync()
        if (!granted) return fail?.(failure(1, 'Permission denied'))
        try {
          const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
          success({ coords: { latitude: coords.latitude, longitude: coords.longitude } })
        } catch {
          fail?.(failure(2, 'Position unavailable'))
        }
      })()
    },
  }
  Object.defineProperty(globalThis.navigator ?? Object.assign(globalThis, { navigator: {} }).navigator, 'geolocation', { value: geolocation, configurable: true })
}
