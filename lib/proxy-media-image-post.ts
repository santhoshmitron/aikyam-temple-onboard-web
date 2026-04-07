import { NextRequest, NextResponse } from 'next/server'
import { getMediaImageBaseUrl } from '@/lib/env'

export type MediaImageSegment = 'presign' | 'complete'

function buildUpstreamHeaders(request: NextRequest): HeadersInit {
  const auth = request.headers.get('authorization')
  const cookie = request.headers.get('cookie')
  const ua =
    request.headers.get('user-agent') || 'devaikyam-ui-media-proxy/1.0'

  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': ua,
    ...(auth ? { Authorization: auth } : {}),
    ...(cookie ? { Cookie: cookie } : {}),
  }
}

function emptyBodyMessage(segment: MediaImageSegment, status: number, url: string): string {
  if (segment === 'presign') {
    if (status === 401) {
      return 'Media presign was rejected (401). Your login token may be missing, expired, or not accepted by the media API — sign out and sign in again, then retry.'
    }
    if (status === 403) {
      return 'Media presign was forbidden (403). Your account may not be allowed to upload images.'
    }
    if (status === 404) {
      return `Media presign URL not found (404). Check MEDIA_API_IMAGE_BASE_URL — requested: ${url}`
    }
    return 'The media service returned an empty response. Verify MEDIA_API_IMAGE_BASE_URL matches your gateway path.'
  }
  if (status === 401) {
    return 'Media complete was rejected (401). Sign out and sign in again, then retry the upload.'
  }
  if (status === 403) {
    return 'Media complete was forbidden (403).'
  }
  if (status === 404) {
    return `Media complete URL not found (404). Check MEDIA_API_IMAGE_BASE_URL — requested: ${url}`
  }
  return 'The media service returned an empty response for complete. Verify MEDIA_API_IMAGE_BASE_URL and your auth token.'
}

/**
 * Forwards POST to {MEDIA_API_IMAGE_BASE_URL}/{segment} (e.g. …/image/presign on the media service).
 */
export async function proxyMediaImagePost(
  request: NextRequest,
  segment: MediaImageSegment
): Promise<NextResponse> {
  try {
    const imageBase = getMediaImageBaseUrl()
    if (!imageBase) {
      return NextResponse.json(
        {
          message:
            'MEDIA_API_IMAGE_BASE_URL is not set. Add it to .env (see .env.example).',
        },
        { status: 503 }
      )
    }

    const body = await request.text()
    const url = `${imageBase}/${segment}`

    const res = await fetch(url, {
      method: 'POST',
      headers: buildUpstreamHeaders(request),
      body: body || undefined,
    })

    const text = await res.text()
    const trimmed = text.replace(/^\uFEFF/, '').trim()

    if (!trimmed) {
      const status = res.status
      return NextResponse.json(
        {
          message: emptyBodyMessage(segment, status, url),
          upstreamStatus: status,
          upstreamStatusText: res.statusText,
          upstreamUrl: url,
        },
        { status: status >= 400 ? status : 502 }
      )
    }

    let data: unknown
    try {
      data = JSON.parse(trimmed)
    } catch {
      return NextResponse.json(
        {
          message:
            segment === 'presign'
              ? 'Media presign returned non-JSON'
              : 'Media complete returned non-JSON',
          upstreamStatus: res.status,
          snippet: trimmed.slice(0, 400),
        },
        { status: res.status >= 400 ? res.status : 502 }
      )
    }

    return NextResponse.json(data, { status: res.status })
  } catch (e: unknown) {
    const message =
      e instanceof Error
        ? e.message
        : segment === 'presign'
          ? 'Presign proxy failed'
          : 'Complete proxy failed'
    return NextResponse.json({ message }, { status: 502 })
  }
}
