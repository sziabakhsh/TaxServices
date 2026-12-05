import { useEffect } from 'react'

type JsonLd = Record<string, unknown>

type SeoProps = {
  title: string
  description: string
  /** Path of this page, e.g. "/services/accounting". Used for canonical and og:url. */
  path: string
  siteName?: string
  /** Absolute URL or a path under the site root. */
  image?: string
  /** Use for pages that should not be indexed (e.g. unknown slug). */
  noindex?: boolean
  jsonLd?: JsonLd | JsonLd[]
}

/**
 * Per-page meta tags without extra dependencies.
 * Set VITE_SITE_URL (e.g. https://example.com) in .env.production so canonical
 * and og:url use the public domain; it falls back to the current origin.
 */
const siteOrigin = (): string => {
  const fromEnv = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim()
  return (fromEnv || window.location.origin).replace(/\/+$/, '')
}

const absolute = (value: string): string =>
  /^https?:\/\//i.test(value) ? value : `${siteOrigin()}${value.startsWith('/') ? '' : '/'}${value}`

type Restore = () => void

function upsertMeta(attr: 'name' | 'property', key: string, content: string): Restore {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  const created = !el
  const previous = el?.getAttribute('content') ?? null

  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)

  return () => {
    if (!el) return
    if (created) el.remove()
    else if (previous !== null) el.setAttribute('content', previous)
  }
}

function upsertCanonical(href: string): Restore {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  const created = !el
  const previous = el?.getAttribute('href') ?? null

  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)

  return () => {
    if (!el) return
    if (created) el.remove()
    else if (previous !== null) el.setAttribute('href', previous)
  }
}

export default function Seo({
  title,
  description,
  path,
  siteName,
  image,
  noindex = false,
  jsonLd,
}: SeoProps) {
  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    const url = `${siteOrigin()}${path}`
    const restores: Restore[] = []
    const previousTitle = document.title

    document.title = title

    restores.push(upsertMeta('name', 'description', description))
    restores.push(upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow'))
    if (!noindex) restores.push(upsertCanonical(url))

    restores.push(upsertMeta('property', 'og:type', 'website'))
    restores.push(upsertMeta('property', 'og:title', title))
    restores.push(upsertMeta('property', 'og:description', description))
    restores.push(upsertMeta('property', 'og:url', url))
    if (siteName) restores.push(upsertMeta('property', 'og:site_name', siteName))
    if (image) restores.push(upsertMeta('property', 'og:image', absolute(image)))

    restores.push(
      upsertMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary'),
    )
    restores.push(upsertMeta('name', 'twitter:title', title))
    restores.push(upsertMeta('name', 'twitter:description', description))
    if (image) restores.push(upsertMeta('name', 'twitter:image', absolute(image)))

    let script: HTMLScriptElement | null = null
    if (jsonLdText) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-seo', 'jsonld')
      script.text = jsonLdText
      document.head.appendChild(script)
    }

    return () => {
      document.title = previousTitle
      restores.forEach((restore) => restore())
      script?.remove()
    }
  }, [title, description, path, siteName, image, noindex, jsonLdText])

  return null
}
