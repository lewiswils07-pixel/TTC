// Help page questions, shared by the web app and the iPhone app.
import { brand } from './brand'
import { plusLink } from './plan'
import { count, rules } from './rules'

/** Common questions. `plus` marks the one about the paid plan, which the iPhone app leaves out. */
export const HELP_QUESTIONS: { q: string; a: string; link?: { to: string; label: string }; plus?: true }[] = [
  {
    q: 'How do I meet people?',
    a: 'Add a trip and we’ll show you members going to the same place at the same time. Or browse Trips and tap Connect on anyone you’d like to travel with.',
    link: { to: '/trips/new', label: 'Add a trip' },
  },
  {
    q: 'How do requests work?',
    a: `Free members can send ${count(rules.requests.perWeekFree, 'request')} a week, and get more each Monday. Nothing beyond your first name, age and home town is shared until someone accepts.`,
  },
  {
    q: 'How do I plan a trip with someone?',
    a: 'Once you’re connected, open your chat with them and tap Plan a trip together. You can choose one of your trips or somewhere new.',
  },
  {
    q: `What does ${brand.plusName} cost?`,
    a: `Founding members get it free for ${count(rules.founding.plusMonths, 'month')}, with no card needed. After that you move to the free plan on your own, and you can stop ${brand.plusName} any time in one tap.`,
    link: { to: plusLink('help'), label: `About ${brand.plusName}` },
    plus: true,
  },
  {
    q: 'I forgot my password',
    a: 'On the sign-in screen, tap Forgotten your password? and we’ll email you a code to choose a new one.',
  },
  {
    q: 'How do I block or report someone?',
    a: 'Tap Block or report at the foot of their card, or in the ⋯ menu of your chat. They aren’t told who reported them.',
  },
  {
    q: 'How do I download or delete my data?',
    a: 'Go to Settings, then Account and data.',
    link: { to: '/account', label: 'Account and data' },
  },
]
