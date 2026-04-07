import { NextRequest, NextResponse } from 'next/server'

function parseCoords(rawUrl: string): { lat: number; lng: number } | null {
  const value = decodeURIComponent(rawUrl.trim())
  if (!value) return null

  const atMatch = value.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
  if (atMatch) return { lat: Number(atMatch[1]), lng: Number(atMatch[2]) }

  const qMatch = value.match(/[?&]q=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
  if (qMatch) return { lat: Number(qMatch[1]), lng: Number(qMatch[2]) }

  const dMatch = value.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)
  if (dMatch) return { lat: Number(dMatch[1]), lng: Number(dMatch[2]) }

  const llMatch = value.match(/[?&]ll=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
  if (llMatch) return { lat: Number(llMatch[1]), lng: Number(llMatch[2]) }

  const pairMatch = value.match(/(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/)
  if (pairMatch) return { lat: Number(pairMatch[1]), lng: Number(pairMatch[2]) }

  return null
}

export async function POST(request: NextRequest) {
  let url = ''
  try {
    const body = await request.json()
    url = (body?.url || '').toString()
  } catch {
    // ignore
  }

  if (!url) {
    return NextResponse.json({ message: 'url is required' }, { status: 400 })
  }

  // Try parsing directly first
  const direct = parseCoords(url)
  if (direct) {
    return NextResponse.json({ coords: direct, resolvedUrl: url })
  }

  try {
    // Follow redirects server-side (works for maps.app.goo.gl short URLs)
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
    })

    const resolvedUrl = res.url || url
    const parsed = parseCoords(resolvedUrl)
    if (!parsed) {
      return NextResponse.json(
        { message: 'Could not extract coordinates from resolved URL', resolvedUrl },
        { status: 422 }
      )
    }

    return NextResponse.json({ coords: parsed, resolvedUrl })
  } catch (e: any) {
    return NextResponse.json(
      { message: 'Failed to resolve map URL', details: e?.message || 'unknown error' },
      { status: 500 }
    )
  }
}

