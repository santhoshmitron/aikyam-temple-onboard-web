import { NextRequest } from 'next/server'
import { proxyMediaImagePost } from '@/lib/proxy-media-image-post'

/** @deprecated Prefer POST /image/complete — kept for cached clients. */
export async function POST(request: NextRequest) {
  return proxyMediaImagePost(request, 'complete')
}
