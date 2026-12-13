// Pages not built into the iPhone app yet open from the web app, in a Safari sheet inside the app.
import * as WebBrowser from 'expo-web-browser'
import { brand } from '@lib/brand'
import { colors } from '../theme'

export function openWeb(path: string): void {
  void WebBrowser.openBrowserAsync(`${brand.appUrl}${path}`, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    controlsColor: colors.accent,
    toolbarColor: colors.paper,
  })
}
