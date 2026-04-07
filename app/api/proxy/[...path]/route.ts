import { NextRequest, NextResponse } from 'next/server'
import { getPublicApiBaseUrl } from '@/lib/env'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params
  return handleRequest(request, resolvedParams, 'GET')
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params
  return handleRequest(request, resolvedParams, 'POST')
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params
  return handleRequest(request, resolvedParams, 'PUT')
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params
  return handleRequest(request, resolvedParams, 'PATCH')
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params
  return handleRequest(request, resolvedParams, 'DELETE')
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}

async function handleRequest(
  request: NextRequest,
  params: { path: string[] },
  method: string
) {
  try {
    const path = params.path.join('/')
    const url = new URL(request.url)
    const searchParams = url.searchParams.toString()

    const apiBase = getPublicApiBaseUrl()
    if (!apiBase) {
      return NextResponse.json(
        {
          message:
            'API proxy is not configured: set NEXT_PUBLIC_API_URL in .env (see .env.example).',
        },
        { status: 503 }
      )
    }
    const baseUrl = apiBase.endsWith('/') ? apiBase.slice(0, -1) : apiBase
    const cleanPath = path.startsWith('/') ? path.slice(1) : path
    const fullUrl = `${baseUrl}/${cleanPath}${searchParams ? `?${searchParams}` : ''}`

    console.log(`[Proxy] ${method} ${fullUrl}`)
    console.log(`[Proxy] Base URL: ${baseUrl}, Path: ${path}`)

    // Get request body if it exists
    let body = null
    let bodyString = null
    if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
      try {
        // Read body as text first, then parse
        const bodyText = await request.text()
        if (bodyText && bodyText.trim()) {
          body = JSON.parse(bodyText)
          bodyString = bodyText // Keep original for forwarding
          console.log('[Proxy] Request body:', body)
        }
      } catch (e: any) {
        console.log('[Proxy] Error reading/parsing body:', e.message)
        // No body or invalid JSON - that's okay, continue without body
      }
    }

    // Only send essential headers to backend (avoid forwarding proxy headers)
    const backendHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    // Only forward Authorization header if present
    const authHeader = request.headers.get('authorization')
    if (authHeader) {
      backendHeaders['Authorization'] = authHeader
    }

    console.log('[Proxy] Backend headers:', backendHeaders)
    console.log('[Proxy] Request body string:', bodyString)

    // Make the request to the backend
    const response = await fetch(fullUrl, {
      method,
      headers: backendHeaders,
      body: bodyString || (body ? JSON.stringify(body) : undefined),
    })

    console.log(`[Proxy] Response status: ${response.status}`)

    // Try to parse JSON, fallback to text if not JSON
    let data
    const contentType = response.headers.get('content-type')
    if (contentType && contentType.includes('application/json')) {
      data = await response.json()
    } else {
      const text = await response.text()
      try {
        data = JSON.parse(text)
      } catch {
        data = { message: text }
      }
    }

    console.log('[Proxy] Response data:', data)

    // Log error details for debugging
    if (response.status >= 400) {
      console.error('[Proxy] Error response:', {
        status: response.status,
        data: data,
        errors: data.error?.errors || data.errors,
      })
    }

    // Return the response with CORS headers
    return NextResponse.json(data, {
      status: response.status,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    })
  } catch (error: any) {
    console.error('[Proxy] Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      cause: error.cause,
    })

    // Return detailed error in development
    const errorResponse: any = {
      error: error.message || 'Proxy request failed',
      path: params.path.join('/'),
      method,
    }

    if (process.env.NODE_ENV === 'development') {
      errorResponse.stack = error.stack
      errorResponse.details = error.cause || error.toString()
    }

    return NextResponse.json(errorResponse, { status: 500 })
  }
}
