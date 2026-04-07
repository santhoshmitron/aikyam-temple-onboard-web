import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

/**
 * Server-side PUT to the presigned URL so the browser avoids R2/S3 CORS (curl is unaffected).
 * Only https URLs to known object-storage hosts are allowed (SSRF guard).
 */
const ALLOWED_HOST_SUFFIXES = [
  '.r2.cloudflarestorage.com',
  '.amazonaws.com',
  '.linodeobjects.com',
]

function isAllowedPresignedPutUrl(urlString: string): boolean {
  let u: URL
  try {
    u = new URL(urlString.trim())
  } catch {
    return false
  }
  if (u.protocol !== 'https:') {
    return false
  }
  const host = u.hostname.toLowerCase()
  return ALLOWED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
}

export const maxDuration = 120

export async function POST(request: NextRequest) {
  const auth = request.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) {
    return NextResponse.json({ message: 'Missing or invalid Authorization' }, { status: 401 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ message: 'Expected multipart form data' }, { status: 400 })
  }

  const putUrlRaw = formData.get('putUrl')
  const file = formData.get('file')
  if (typeof putUrlRaw !== 'string' || !putUrlRaw.trim()) {
    return NextResponse.json({ message: 'putUrl is required' }, { status: 400 })
  }
  if (!(file instanceof Blob) || file.size <= 0) {
    return NextResponse.json({ message: 'file is required' }, { status: 400 })
  }

  const putUrl = putUrlRaw.trim()
  if (!isAllowedPresignedPutUrl(putUrl)) {
    return NextResponse.json(
      {
        message:
          'putUrl host is not an allowed storage endpoint. Use presigned URLs from your media service.',
      },
      { status: 400 }
    )
  }

  const contentType = file.type || 'application/octet-stream'
  const body = Buffer.from(await file.arrayBuffer())

  try {
    const res = await fetch(putUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(body.length),
      },
      body,
    })

    if (!res.ok) {
      const snippet = (await res.text().catch(() => '')).slice(0, 300)
      return NextResponse.json(
        {
          message: `Storage returned ${res.status} ${res.statusText}`,
          snippet,
        },
        { status: 502 }
      )
    }

    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const message =
      e instanceof Error ? e.message : 'PUT to storage failed'
    return NextResponse.json(
      {
        message: `Could not reach storage (is the presign URL still valid?). ${message}`,
      },
      { status: 502 }
    )
  }
}
