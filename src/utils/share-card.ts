import { cardQuery } from './card-text'

export function cardShareURL(dedication: string, message: string) {
  const url = new URL(import.meta.env.BASE_URL, location.origin)
  url.search = cardQuery({ dedication, message })
  return url.href
}

export async function shareCard(url: string): Promise<'shared' | 'copied' | 'manual' | 'idle'> {
  const data = { url }

  if (navigator.canShare?.(data)) {
    try {
      await navigator.share(data)
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'idle'
    }
  }

  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(url)
      return 'copied'
    } catch {
      return 'manual'
    }
  }

  return 'manual'
}
