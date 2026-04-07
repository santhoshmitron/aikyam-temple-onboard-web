import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { isTokenExpired } from './lib/auth'

export function middleware(request: NextRequest) {
  const token = request.cookies.get('temple_connect_token')?.value
  const { pathname } = request.nextUrl

  // Public routes that don't require authentication
  const publicRoutes = ['/login', '/']
  const isPublicRoute = publicRoutes.includes(pathname)

  /** Rewrites to /api/image/*; allow Bearer-only clients (same as skipping /api in matcher). */
  const isMediaImageAlias =
    pathname === '/image/presign' || pathname === '/image/complete'

  const hasValidToken = token && !isTokenExpired(token)

  if (token && !hasValidToken && isPublicRoute) {
    const response = NextResponse.next()
    response.cookies.delete('temple_connect_token')
    return response
  }

  // If accessing a protected route without a valid token, redirect to login
  if (!isPublicRoute && !isMediaImageAlias && !hasValidToken) {
    const response = NextResponse.redirect(new URL('/login', request.url))
    if (token) {
      response.cookies.delete('temple_connect_token')
    }
    return response
  }

  // If accessing login page with a valid token, redirect to dashboard
  if (pathname === '/login' && hasValidToken) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
