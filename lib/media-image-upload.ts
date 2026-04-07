import { getStoredAuth } from '@/lib/auth'

const MAX_BYTES = 15 * 1024 * 1024 // 15 MB

export type ImagePresignPayload = {
  url: string
  key: string
  mediaId: string
  expires?: number
  /** Some gateways may include this; completion can use media id alone. */
  uploadId?: string
}

function unwrapPayload(json: unknown): unknown {
  if (
    json &&
    typeof json === 'object' &&
    'data' in json &&
    (json as { data: unknown }).data != null
  ) {
    return (json as { data: unknown }).data
  }
  return json
}

function pickString(
  raw: Record<string, unknown>,
  ...keys: string[]
): string {
  for (const k of keys) {
    const v = raw[k]
    if (typeof v === 'string' && v.trim().length > 0) return v.trim()
  }
  return ''
}

/**
 * Normalizes presign JSON (plain media service shape, ApiResponse.data, or snake_case).
 */
export function parsePresignResponse(json: unknown): ImagePresignPayload {
  const unwrapped = unwrapPayload(json)
  if (unwrapped == null || typeof unwrapped !== 'object' || Array.isArray(unwrapped)) {
    throw new Error('Presign response was not a JSON object')
  }
  const raw = unwrapped as Record<string, unknown>

  const url = pickString(
    raw,
    'url',
    'presignedUrl',
    'presigned_url',
    'uploadUrl',
    'upload_url'
  )
  const key = pickString(
    raw,
    'key',
    'storagePath',
    'storage_path',
    'objectKey',
    'object_key'
  )
  const mediaId = pickString(
    raw,
    'mediaId',
    'media_id',
    'id',
    'assetId',
    'asset_id'
  )
  const uploadId = pickString(raw, 'uploadId', 'upload_id') || undefined
  const exp = raw.expires
  const expires = typeof exp === 'number' ? exp : undefined

  if (!url || !key || !mediaId) {
    const hint = pickString(raw, 'message', 'error', 'detail')
    throw new Error(
      hint
        ? `Presign failed: ${hint}`
        : 'Presign response missing url, key, or mediaId (check MEDIA_API_IMAGE_BASE_URL)'
    )
  }
  return { url, key, mediaId, expires, uploadId }
}

async function sha256Hex(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer()
  const hash = await crypto.subtle.digest('SHA-256', buf)
  const bytes = new Uint8Array(hash)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function assertImageFile(file: File) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPEG, PNG, or WebP).')
  }
  if (file.size <= 0) {
    throw new Error('File is empty.')
  }
  if (file.size > MAX_BYTES) {
    throw new Error(`Image must be ${MAX_BYTES / 1024 / 1024} MB or smaller.`)
  }
}

/**
 * Same flow as the media service curl: presign → PUT file to returned url → complete.
 * Complete body matches POST /image/complete (id, uploadId, key, size, sha256).
 * Returns `assetId` (= mediaId) for temple profile avatar / banner APIs.
 */
export async function uploadImageThroughPresign(
  file: File,
  options?: { description?: string }
): Promise<{ assetId: string }> {
  assertImageFile(file)

  const { token } = getStoredAuth()
  if (!token) {
    throw new Error('You must be signed in to upload images.')
  }

  const contentType = file.type || 'image/jpeg'
  const metadata =
    options?.description && options.description.trim()
      ? { description: options.description.trim() }
      : {}

  let presignRes: Response
  try {
    presignRes = await fetch('/api/image/presign', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        contentType,
        size: file.size,
        metadata,
      }),
    })
  } catch (e: unknown) {
    const hint =
      e instanceof TypeError ? ' (network — is Next dev running?)' : ''
    throw new Error(`Presign request failed${hint}`)
  }

  const presignJson: unknown = await presignRes.json().catch(() => ({}))
  if (!presignRes.ok) {
    let msg = `Presign failed (${presignRes.status})`
    if (presignJson && typeof presignJson === 'object' && 'message' in presignJson) {
      const m = (presignJson as { message: unknown }).message
      if (m != null && m !== '') msg = String(m)
    }
    throw new Error(msg)
  }

  const presign = parsePresignResponse(presignJson)

  // Browser → R2/S3 PUT often fails with "Failed to fetch" without bucket CORS. Upload via Next instead.
  const putForm = new FormData()
  putForm.set('putUrl', presign.url)
  putForm.set('file', file, file.name || 'upload')

  let putRes: Response
  try {
    putRes = await fetch('/api/image/put', {
      method: 'POST',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: putForm,
    })
  } catch (e: unknown) {
    const hint =
      e instanceof TypeError
        ? ' Network error (check dev server and VPN).'
        : ''
    throw new Error(`Upload to storage failed.${hint}`)
  }

  const putJson: unknown = await putRes.json().catch(() => ({}))
  if (!putRes.ok) {
    let msg = `Upload to storage failed (${putRes.status})`
    if (putJson && typeof putJson === 'object' && 'message' in putJson) {
      const m = (putJson as { message: unknown }).message
      if (m != null && String(m) !== '') msg = String(m)
    }
    throw new Error(msg)
  }

  const sha256 = await sha256Hex(file)

  const completeBody = {
    id: presign.mediaId,
    uploadId: presign.uploadId ?? presign.mediaId,
    key: presign.key,
    size: file.size,
    sha256,
  }

  const completeRes = await fetch('/api/image/complete', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(completeBody),
  })

  const completeText = await completeRes.text()
  let completeJson: unknown
  try {
    completeJson = completeText.trim() ? JSON.parse(completeText) : {}
  } catch {
    throw new Error(
      `Complete response was not JSON (HTTP ${completeRes.status}). ${completeText.slice(0, 200)}`
    )
  }

  if (!completeRes.ok) {
    let msg = `Complete failed (${completeRes.status})`
    if (completeJson && typeof completeJson === 'object') {
      const o = completeJson as Record<string, unknown>
      const m = o.message ?? o.error ?? o.detail
      if (m != null && String(m) !== '') msg = String(m)
      if (o.snippet != null) msg += ` — ${String(o.snippet).slice(0, 120)}`
    }
    throw new Error(msg)
  }

  return { assetId: presign.mediaId }
}
