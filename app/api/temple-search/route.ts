import { NextRequest, NextResponse } from 'next/server'

type SearchRequestBody = {
  q?: string
  lat?: number
  lng?: number
  radiusKm?: number
  limit?: number
}

export async function POST(request: NextRequest) {
  const baseUrl = process.env.MEILISEARCH_URL
  const masterKey = process.env.MEILISEARCH_MASTER_KEY

  if (!baseUrl) {
    return NextResponse.json(
      { message: 'MEILISEARCH_URL is not configured' },
      { status: 500 }
    )
  }
  if (!masterKey) {
    return NextResponse.json(
      { message: 'MEILISEARCH_MASTER_KEY is not configured' },
      { status: 500 }
    )
  }

  let body: SearchRequestBody = {}
  try {
    body = await request.json()
  } catch {
    // allow empty body
  }

  const q = (body.q || '').toString()
  const lat = typeof body.lat === 'number' ? body.lat : undefined
  const lng = typeof body.lng === 'number' ? body.lng : undefined
  const radiusKm = typeof body.radiusKm === 'number' ? body.radiusKm : 5
  const limit = typeof body.limit === 'number' ? body.limit : 20

  const filterParts: string[] = []
  if (typeof lat === 'number' && typeof lng === 'number') {
    const meters = Math.max(0, radiusKm) * 1000
    // Meilisearch Geo filter syntax
    filterParts.push(`_geoRadius(${lat}, ${lng}, ${meters})`)
  }

  const searchPayload: Record<string, unknown> = {
    q,
    limit,
  }
  if (filterParts.length > 0) {
    searchPayload.filter = filterParts[0]
  }

  const url = `${baseUrl.replace(/\/$/, '')}/indexes/all_temple_data/search`

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${masterKey}`,
    },
    body: JSON.stringify(searchPayload),
    cache: 'no-store',
  })

  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await res.json()
    : await res.text()

  return NextResponse.json(data, { status: res.status })
}

