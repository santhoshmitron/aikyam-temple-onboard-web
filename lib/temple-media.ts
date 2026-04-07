/**
 * Temple profile avatar/banner: API may include `variants` maps from media playback,
 * or only `assetId` when variants are empty. CDN fallback uses NEXT_PUBLIC_MEDIA_CDN_BASE (see lib/env.ts).
 */

import { getPublicMediaCdnBase } from '@/lib/env'

export type ProfileMediaLike = {
  assetId?: string
  variants?: Record<string, unknown>
}

function coerceMediaUrl(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim()
  }
  if (value && typeof value === 'object' && 'url' in value) {
    const u = (value as { url?: unknown }).url
    if (typeof u === 'string' && u.trim().length > 0) return u.trim()
  }
  return undefined
}

/** Pick best URL from playback variants map. */
export function pickVariantUrl(asset?: ProfileMediaLike | null): string | undefined {
  if (!asset?.variants || typeof asset.variants !== 'object') {
    return undefined
  }
  const v = asset.variants as Record<string, unknown>
  const keys = Object.keys(v)
  if (keys.length === 0) return undefined

  const preferred = [
    'full',
    'avatar',
    'webp_avatar',
    'large',
    'medium',
    'thumbnail',
    'thumb',
    'default',
    'original',
    'banner',
    'cover',
  ]
  for (const k of preferred) {
    const url = coerceMediaUrl(v[k])
    if (url) return url
  }
  for (const key of keys) {
    const url = coerceMediaUrl(v[key])
    if (url) return url
  }
  return undefined
}

/** Image CDN URL for a media asset ULID (same pattern as Aikyam backend). */
export function cdnSourceImageUrl(
  assetId: string,
  options: { width: number; height?: number; quality?: number }
): string {
  const base = getPublicMediaCdnBase()
  if (!base) {
    return ''
  }
  const params = new URLSearchParams({
    width: String(options.width),
    quality: String(options.quality ?? 85),
    format: 'auto',
  })
  if (options.height != null) {
    params.set('height', String(options.height))
  }
  const id = encodeURIComponent(assetId.trim())
  return `${base}/media/${id}/source.jpg?${params.toString()}`
}

/**
 * Resolve a display URL for temple profile avatar or banner.
 */
export function resolveTempleProfileImageUrl(
  asset: ProfileMediaLike | null | undefined,
  role: 'avatar' | 'banner'
): string | undefined {
  const fromVariants = pickVariantUrl(asset)
  if (fromVariants) return fromVariants

  const id = asset?.assetId?.trim()
  if (!id) return undefined

  const cdn =
    role === 'avatar'
      ? cdnSourceImageUrl(id, { width: 512, height: 512, quality: 85 })
      : cdnSourceImageUrl(id, { width: 1600, quality: 85 })
  return cdn || undefined
}

/** Normalize API assets (nested avatar/banner or flat avatarAssetId from Mongo). */
export function normalizeTempleProfileAssets(raw: unknown): {
  avatar?: ProfileMediaLike
  banner?: ProfileMediaLike
} | undefined {
  if (raw == null || typeof raw !== 'object') return undefined
  const a = raw as Record<string, unknown>

  if (a.avatar != null || a.banner != null) {
    return {
      avatar: a.avatar as ProfileMediaLike | undefined,
      banner: a.banner as ProfileMediaLike | undefined,
    }
  }

  const avatarId =
    typeof a.avatarAssetId === 'string' ? a.avatarAssetId.trim() : ''
  const bannerId =
    typeof a.bannerAssetId === 'string' ? a.bannerAssetId.trim() : ''

  if (!avatarId && !bannerId) return undefined

  return {
    ...(avatarId ? { avatar: { assetId: avatarId } } : {}),
    ...(bannerId ? { banner: { assetId: bannerId } } : {}),
  }
}
