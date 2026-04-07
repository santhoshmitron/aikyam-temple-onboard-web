import { NextRequest } from 'next/server'
import { proxyMediaImagePost } from '@/lib/proxy-media-image-post'

export async function POST(request: NextRequest) {
  return proxyMediaImagePost(request, 'complete')
}
