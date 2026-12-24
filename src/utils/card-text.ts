import { safeDecode } from './safe-decode'
import type { VaraFontOptions } from './vara-text'

export interface ReceivedCardText {
  dedication: string
  message: string
}

function decodeText(value: unknown) {
  if (typeof value !== 'string') return ''
  try {
    return decodeURIComponent(value).trim()
  } catch {
    return value.trim()
  }
}

export function cardQuery({ dedication, message }: ReceivedCardText) {
  return btoa(
    JSON.stringify({
      dedication: encodeURIComponent(dedication),
      message: encodeURIComponent(message),
    }),
  )
}

function readCardQuery(search: string) {
  // Apps like Facebook append their own parameters (&fbclid=…) after the card data.
  return safeDecode<Partial<Record<keyof ReceivedCardText, unknown>> | null>(
    search.slice(1).split('&')[0],
    null,
  )
}

if (import.meta.env.DEV) {
  const sample = { dedication: "Papa' & co", message: '100% joy\n+/=?' }
  const decoded = readCardQuery(`?${cardQuery(sample)}&fbclid=x`)
  console.assert(
    decodeText(decoded?.dedication) === sample.dedication &&
      decodeText(decoded?.message) === sample.message,
    'Card link round trip failed',
  )
}

const received = readCardQuery(location.search)
export const customCardMessage = decodeText(received?.message ?? import.meta.env.VITE_MESSAGE)

export const currentCardText: ReceivedCardText = {
  dedication:
    decodeText(received?.dedication ?? import.meta.env.VITE_DEDICATION) || 'From Rolis',
  message: customCardMessage || "I hope you're always happy and have kind people around you.",
}

interface CardPageLayout extends Partial<VaraFontOptions> {
  position: [number, number, number]
  rotation: [number, number, number]
  lineWidth: number
  scale: number
}

export const cardTextLayout = {
  dedication: {
    position: [1.83, 0.02, 0],
    rotation: [-Math.PI / 2, 0, 0],
    lineWidth: 0.01,
    scale: 0.2,
    maxWidth: 6,
    textAlign: 'center',
    center: true,
  },
  message: {
    position: [3.4, -0.02, -2.25],
    rotation: [Math.PI / 2, 0, Math.PI],
    lineWidth: 0.015,
    scale: 0.2,
    maxWidth: 10,
  },
} satisfies Record<keyof ReceivedCardText, CardPageLayout>
