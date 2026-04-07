'use client'

import { useAuth } from '@/lib/auth-context'
import { isTokenExpired } from '@/lib/auth'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import LoadingSpinner from './LoadingSpinner'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, token, logout, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) {
      return
    }

    if (!user || isTokenExpired(token)) {
      if (isTokenExpired(token)) {
        logout()
      }
      router.replace('/login')
    }
  }, [user, token, logout, isLoading, router])

  if (isLoading) {
    return <LoadingSpinner />
  }

  if (!user || isTokenExpired(token)) {
    return null
  }

  return <>{children}</>
}
