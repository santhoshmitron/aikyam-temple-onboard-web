/**
 * All external API / CDN base URLs come from environment variables.
 * See `.env.example` for names and examples.
 */

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '')
}

/**
 * Main Aikyam REST API base (server-side proxy, SSR axios). From `NEXT_PUBLIC_API_URL` in `.env` only.
 */
export function getPublicApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim()
  return raw ? trimTrailingSlash(raw) : ''
}

/**
 * Image presign/complete upstream base (server routes). From `MEDIA_API_IMAGE_BASE_URL` in `.env`.
 * Handlers append `/presign` and `/complete` (media control plane: `/image/presign`, `/image/complete`).
 *
 * If you set only the service origin (e.g. `http://localhost:8081`), `/image` is appended automatically.
 * If you already include a path (`.../image` or `.../media/image`), it is left as-is.
 */
export function getMediaImageBaseUrl(): string {
  const raw = process.env.MEDIA_API_IMAGE_BASE_URL?.trim()
  if (!raw) {
    return ''
  }
  const trimmed = trimTrailingSlash(raw)
  if (trimmed.endsWith('/image') || trimmed.endsWith('/media/image')) {
    return trimmed
  }
  try {
    const u = new URL(trimmed)
    if (!u.pathname || u.pathname === '/') {
      return `${trimmed.replace(/\/+$/, '')}/image`
    }
  } catch {
    return trimmed
  }
  return trimmed
}

/**
 * Media CDN origin (browser fallbacks). From `NEXT_PUBLIC_MEDIA_CDN_BASE` in `.env` only.
 */
export function getPublicMediaCdnBase(): string {
  const raw = process.env.NEXT_PUBLIC_MEDIA_CDN_BASE?.trim()
  return raw ? trimTrailingSlash(raw) : ''
}
