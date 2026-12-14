// Choosing a photo: the iPhone's own picker with a 3:4 crop, then made smaller and saved as a new JPEG,
// so only the pixels leave the phone (no location or camera details), like the web app's preparePhoto.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { ActionSheetIOS } from 'react-native'
import { FriendlyError } from '@lib/errors'

const MAX_SIDE = 1024

/** A photo ready to upload: `uri` to show it now, `data` for Supabase. Null if they cancelled. */
export type PickedPhoto = { uri: string; data: Blob }

async function prepare(asset: ImagePicker.ImagePickerAsset): Promise<PickedPhoto> {
  const context = ImageManipulator.manipulate(asset.uri)
  if (asset.height > MAX_SIDE) context.resize({ height: MAX_SIDE })
  const image = await context.renderAsync()
  const saved = await image.saveAsync({ compress: 0.85, format: SaveFormat.JPEG })
  // Supabase uploads an ArrayBuffer from the phone (a Blob arrives empty).
  const data = (await (await fetch(saved.uri)).arrayBuffer()) as unknown as Blob
  return { uri: saved.uri, data }
}

/** Asks "Take a photo" or "Choose from library", then the crop. `crop` false keeps the photo's own shape. */
export function pickPhoto(crop = true): Promise<PickedPhoto | null> {
  return new Promise((resolve, reject) => {
    ActionSheetIOS.showActionSheetWithOptions({ options: ['Take a photo', 'Choose from library', 'Cancel'], cancelButtonIndex: 2 }, async (index) => {
      try {
        if (index === 2) return resolve(null)
        const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: crop, aspect: crop ? [3, 4] : undefined, quality: 1 }
        if (index === 0) {
          const { granted } = await ImagePicker.requestCameraPermissionsAsync()
          if (!granted) throw new FriendlyError('Camera access is turned off for Sodalis. You can turn it on in Settings, or choose from your library.')
        }
        const result = index === 0 ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options)
        resolve(result.canceled ? null : await prepare(result.assets[0]))
      } catch (e) {
        reject(e instanceof FriendlyError ? e : new FriendlyError('We couldn’t open that photo. Please try a different one.'))
      }
    })
  })
}
