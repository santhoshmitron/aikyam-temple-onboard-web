'use client'

import { useAuth } from '@/lib/auth-context'
import { isTokenExpired } from '@/lib/auth'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import TempleHeader from '@/components/TempleHeader'
import OnboardTemple from '@/components/OnboardTemple'
import TempleProfile from '@/components/TempleProfile'
import { templeAPI } from '@/lib/api'
import { motion } from 'framer-motion'
import {
  Plus,
  RefreshCw,
  MapPin,
  Info,
} from 'lucide-react'
import LoadingSpinner from '@/components/LoadingSpinner'
import toast from 'react-hot-toast'

interface Temple {
  id: string
  entityType: string
  names: {
    canonical: string
    locale?: Record<string, string[]>
  }
  descriptions?: {
    locale?: Record<string, string>
  }
  metadata?: {
    isVerified: boolean
    createdBy: string
    createdAt: string
  }
  temple?: {
    mainDeity: string
    festivals: string[]
    locatedAt: string
  }
  status: string
  schemaVersion: number
}

export default function Dashboard() {
  const { user, token, logout, isLoading } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [temples, setTemples] = useState<Temple[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showOnboardModal, setShowOnboardModal] = useState(false)
  const [selectedTempleId, setSelectedTempleId] = useState<string | null>(null)
  const [showTempleProfile, setShowTempleProfile] = useState(false)

  useEffect(() => {
    if (isLoading) {
      return
    }

    if (!user || isTokenExpired(token)) {
      if (user && isTokenExpired(token)) {
        toast.error('Your session has expired. Please login again.')
        logout()
      }
      router.replace('/login')
    }
  }, [user, token, logout, isLoading, router])

  // Auto-open onboarding modal if coming from login
  useEffect(() => {
    if (searchParams.get('onboard') === 'true') {
      setShowOnboardModal(true)
      // Remove query parameter from URL
      router.replace('/dashboard', { scroll: false })
    }
  }, [searchParams, router])

  // Fetch all active temples
  const fetchTemples = async () => {
    try {
      setLoading(true)
      console.log('🏛️ Fetching active temples...')

      const response = await templeAPI.listTemples({
        status: 'ACTIVE',
        page: 0,
        size: 50,
      })

      console.log('✅ Temples response:', response.data)

      let templesList: Temple[] = []

      if (response.data.data?.content) {
        templesList = response.data.data.content
      } else if (Array.isArray(response.data.data)) {
        templesList = response.data.data
      } else if (Array.isArray(response.data)) {
        templesList = response.data
      }

      setTemples(templesList)
      console.log(`🎉 Successfully loaded ${templesList.length} temples`)

      if (templesList.length > 0) {
        toast.success(`✅ Loaded ${templesList.length} active temples`)
      }
    } catch (error: any) {
      console.error('❌ Failed to fetch temples:', error)
      console.error('❌ Error response:', error.response?.data)
      toast.error(error.response?.data?.message || 'Failed to fetch temples')
      setTemples([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isLoading && user && !isTokenExpired(token)) {
      fetchTemples()
    } else if (!isLoading) {
      setLoading(false)
    }
  }, [isLoading, user, token])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchTemples()
    setRefreshing(false)
    toast.success('🪔 Content refreshed')
  }

  const handleViewProfile = (templeId: string) => {
    setSelectedTempleId(templeId)
    setShowTempleProfile(true)
  }

  const getTempleImage = (temple: Temple): string | null => {
    // Try to get temple image from metadata or use a default
    return null
  }

  const getTempleCity = (temple: Temple): string => {
    // Extract city from locatedAt or return N/A
    return 'Sacred Site'
  }

  if (isLoading || loading) {
    return <LoadingSpinner />
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-saffron-500 border-t-transparent mx-auto mb-4" />
          <p className="text-saffron-600">Redirecting...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-saffron-50 via-saffron-100 to-maroon-50">
      <TempleHeader />
      <OnboardTemple
        open={showOnboardModal}
        onClose={() => setShowOnboardModal(false)}
        onSuccess={fetchTemples}
      />
      <TempleProfile
        templeId={selectedTempleId || ''}
        open={showTempleProfile}
        onClose={() => {
          setShowTempleProfile(false)
          setSelectedTempleId(null)
        }}
      />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex justify-between items-center mb-8"
        >
          <div>
            <h1 className="text-3xl font-serif font-bold text-divine">
              🏛️ Divine Temples
            </h1>
            <p className="text-saffron-600 mt-2">
              Explore all active temples and their sacred profiles
            </p>
            {temples.length > 0 && (
              <p className="text-sm text-saffron-500 mt-1">
                {temples.length} temple{temples.length !== 1 ? 's' : ''} available
              </p>
            )}
          </div>
          <div className="flex space-x-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleRefresh}
              disabled={refreshing}
              className="divine-button flex items-center space-x-2"
            >
              <RefreshCw
                className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowOnboardModal(true)}
              className="divine-button flex items-center space-x-2 divine-glow"
            >
              <Plus className="w-5 h-5" />
              <span>Onboard Temple</span>
            </motion.button>
          </div>
        </motion.div>

        {/* Temples Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.isArray(temples) && temples.length > 0 ? (
            temples.map((temple, index) => (
              <motion.div
                key={temple.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
                className="divine-card overflow-hidden hover:shadow-xl transition-all group cursor-pointer"
              >
                {/* Header Background */}
                <div className="h-32 bg-gradient-to-br from-saffron-300 to-maroon-400 flex items-center justify-center">
                  <div className="om-symbol text-6xl opacity-50">ॐ</div>
                </div>

                {/* Content */}
                <div className="p-6">
                  {/* Temple Name */}
                  <h3 className="text-xl font-serif font-bold text-divine mb-2 line-clamp-2 group-hover:text-saffron-700 transition">
                    {temple.names.canonical}
                  </h3>

                  {/* Location */}
                  <div className="flex items-center gap-2 text-sm text-saffron-600 mb-3">
                    <MapPin className="w-4 h-4 flex-shrink-0" />
                    <span>{getTempleCity(temple)}</span>
                  </div>

                  {/* Description */}
                  {temple.descriptions?.locale?.en && (
                    <p className="text-saffron-700 text-sm line-clamp-2 mb-4">
                      {temple.descriptions.locale.en}
                    </p>
                  )}

                  {/* Main Deity */}
                  {temple.temple?.mainDeity && (
                    <div className="mb-4 p-3 bg-saffron-50 rounded-lg border border-saffron-200">
                      <p className="text-xs text-saffron-600 font-medium mb-1">
                        🙏 Main Deity
                      </p>
                      <p className="text-sm text-saffron-800 font-semibold">
                        {temple.temple.mainDeity}
                      </p>
                    </div>
                  )}

                  {/* Status Badge */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-xs text-green-700 font-medium">
                        {temple.status}
                      </span>
                    </div>
                    {temple.metadata?.isVerified && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">
                        ✓ Verified
                      </span>
                    )}
                  </div>

                  {/* View Profile Button */}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleViewProfile(temple.id)}
                    className="w-full divine-button flex items-center justify-center gap-2 text-sm"
                  >
                    <Info className="w-4 h-4" />
                    View Profile
                  </motion.button>
                </div>
              </motion.div>
            ))
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-16 col-span-full divine-card"
            >
              <div className="om-symbol text-6xl mb-4">🏛️</div>
              <h3 className="text-xl font-serif text-saffron-700 mb-2">
                No temples yet
              </h3>
              <p className="text-saffron-600 mb-6">
                Be the first to onboard a sacred temple
              </p>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowOnboardModal(true)}
                className="divine-button"
              >
                <Plus className="w-5 h-5 mr-2 inline" />
                Onboard First Temple
              </motion.button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}
