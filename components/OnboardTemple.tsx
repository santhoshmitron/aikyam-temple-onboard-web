'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, X, Loader, LocateFixed, Link as LinkIcon, Search } from 'lucide-react'
import { templeAPI } from '@/lib/api'
import toast from 'react-hot-toast'

interface OnboardTempleProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

interface FormData {
  placeName: string
  placeLongitude: number
  placeLatitude: number
  mainDeity: string
  templeName: string
}

type SearchHit = {
  id?: string
  templeId?: string
  name?: string
  deity?: string
  city?: string
  district?: string
  state?: string
  _geo?: { lat?: number; lng?: number }
}

type ActiveTab = 'search' | 'onboard'

const initialFormData: FormData = {
  placeName: '',
  placeLongitude: 77.5562,
  placeLatitude: 12.9971,
  mainDeity: '',
  templeName: '',
}

export default function OnboardTemple({
  open,
  onClose,
  onSuccess,
}: OnboardTempleProps) {
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [activeTab, setActiveTab] = useState<ActiveTab>('search')
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchResults, setSearchResults] = useState<SearchHit[]>([])
  const [pinUrl, setPinUrl] = useState('')
  const [locating, setLocating] = useState(false)
  const [searchLatitude, setSearchLatitude] = useState<number>(initialFormData.placeLatitude)
  const [searchLongitude, setSearchLongitude] = useState<number>(initialFormData.placeLongitude)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: parseFloat(value) || 0,
    }))
  }

  const handleSearchNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    const parsed = parseFloat(value) || 0
    if (name === 'searchLatitude') setSearchLatitude(parsed)
    if (name === 'searchLongitude') setSearchLongitude(parsed)
  }

  const searchNearby = async () => {
    const hasCoords =
      Number.isFinite(searchLongitude) && Number.isFinite(searchLatitude)
    if (!hasCoords) {
      toast.error('Set latitude/longitude first (manual, pin URL, or current location)')
      return
    }

    setSearchLoading(true)
    try {
      const res = await fetch('/api/temple-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          q: searchQuery,
          lat: searchLatitude,
          lng: searchLongitude,
          radiusKm: 5,
          limit: 20,
        }),
      })

      const data = await res.json()
      const hits: SearchHit[] = Array.isArray(data?.hits) ? data.hits : []
      setSearchResults(hits)

      if (!res.ok) {
        toast.error(data?.message || 'Failed to search temples')
        return
      }

      if (hits.length === 0) {
        toast('No temples found within 5km', { duration: 2500 })
      }
    } catch (e: any) {
      console.error('❌ Temple search error:', e)
      toast.error('Temple search failed')
    } finally {
      setSearchLoading(false)
    }
  }

  const parseCoordsFromGooglePinUrl = (url: string): { lat: number; lng: number } | null => {
    const value = decodeURIComponent(url.trim())
    if (!value) return null

    // Common Google Maps format: .../@12.6651458,75.6180034,17z
    const atMatch = value.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
    if (atMatch) {
      return { lat: Number(atMatch[1]), lng: Number(atMatch[2]) }
    }

    // Query style format: ...?q=12.6651458,75.6180034
    const qMatch = value.match(/[?&]q=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
    if (qMatch) {
      return { lat: Number(qMatch[1]), lng: Number(qMatch[2]) }
    }

    // Google place link format: ...!3d12.6651458!4d75.6180034
    const dMatch = value.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)
    if (dMatch) {
      return { lat: Number(dMatch[1]), lng: Number(dMatch[2]) }
    }

    // Other map links might use ll=lat,lng
    const llMatch = value.match(/[?&]ll=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
    if (llMatch) {
      return { lat: Number(llMatch[1]), lng: Number(llMatch[2]) }
    }

    // Fallback: first coordinate pair in URL
    const pairMatch = value.match(/(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/)
    if (pairMatch) {
      return { lat: Number(pairMatch[1]), lng: Number(pairMatch[2]) }
    }

    return null
  }

  const applyPinUrlCoordinates = async () => {
    const direct = parseCoordsFromGooglePinUrl(pinUrl)
    if (direct) {
      setSearchLatitude(direct.lat)
      setSearchLongitude(direct.lng)
      setFormData((prev) => ({
        ...prev,
        placeLatitude: direct.lat,
        placeLongitude: direct.lng,
      }))
      toast.success('Coordinates extracted from pin URL')
      return
    }

    try {
      const res = await fetch('/api/maps/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: pinUrl }),
      })
      const data = await res.json()
      if (!res.ok || !data?.coords) {
        toast.error(data?.message || 'Could not parse coordinates from Google pin URL')
        return
      }

      const coords = data.coords as { lat: number; lng: number }
      setSearchLatitude(coords.lat)
      setSearchLongitude(coords.lng)
      setFormData((prev) => ({
        ...prev,
        placeLatitude: coords.lat,
        placeLongitude: coords.lng,
      }))
      toast.success('Coordinates extracted from pin URL')
    } catch (e) {
      toast.error('Could not parse coordinates from Google pin URL')
    }
  }

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in this browser')
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(7))
        const lng = Number(pos.coords.longitude.toFixed(7))
        setSearchLatitude(lat)
        setSearchLongitude(lng)
        setFormData((prev) => ({
          ...prev,
          placeLatitude: lat,
          placeLongitude: lng,
        }))
        setLocating(false)
        toast.success('Current location applied')
      },
      (err) => {
        setLocating(false)
        toast.error(`Failed to fetch current location: ${err.message}`)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const useSearchResult = (hit: SearchHit) => {
    const lat = typeof hit._geo?.lat === 'number' ? hit._geo.lat : searchLatitude
    const lng = typeof hit._geo?.lng === 'number' ? hit._geo.lng : searchLongitude
    const deity = (hit.deity || '').toLowerCase() === 'unknown' ? '' : hit.deity || ''
    const placeName = hit.city || hit.district || hit.state || formData.placeName

    setSearchLatitude(lat)
    setSearchLongitude(lng)
    setFormData((prev) => ({
      ...prev,
      placeName,
      placeLatitude: lat,
      placeLongitude: lng,
      templeName: hit.name || prev.templeName,
      mainDeity: deity || prev.mainDeity,
    }))

    toast.success('Selected temple data applied to form')
    setActiveTab('onboard')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Validate required fields
      const hasCoords =
        Number.isFinite(formData.placeLongitude) && Number.isFinite(formData.placeLatitude)

      if (!formData.placeName || !hasCoords || !formData.mainDeity || !formData.templeName) {
        toast.error('Please fill in all required fields')
        setLoading(false)
        return
      }

      // Prepare payload with ONLY mandatory fields (no optional fields)
      const payload = {
        place: {
          name: formData.placeName,
          geo: {
            coordinates: [formData.placeLongitude, formData.placeLatitude],
          },
        },
        mainDeity: {
          name: formData.mainDeity,
        },
        temple: {
          name: formData.templeName,
        },
        templeProfile: {
          names: {
            en: formData.templeName,
          },
        },
      }

      console.log('📤 Submitting temple onboard payload:', payload)

      toast.loading('Onboarding temple...', { id: 'temple-onboard' })
      const response = await templeAPI.onboardTemple(payload)

      if (response.data.success) {
        toast.success('🏛️ Temple onboarded successfully!', { id: 'temple-onboard' })
        setFormData(initialFormData)
        onSuccess()
        onClose()
      } else {
        const errorMsg = response.data.message || 'Failed to onboard temple'
        toast.error(errorMsg, { id: 'temple-onboard' })
        
        // Log validation errors if present
        if (response.data.error?.errors) {
          console.error('Validation errors:', response.data.error.errors)
          const errorMessages = response.data.error.errors.map((e: any) => 
            `${e.field || 'unknown'}: ${e.message || 'validation failed'}`
          ).join(', ')
          toast.error(`Validation errors: ${errorMessages}`, { duration: 5000 })
        }
      }
    } catch (error: any) {
      console.error('❌ Error onboarding temple:', error)
      
      // Handle specific error cases
      let errorMessage = error.response?.data?.message || error.message || 'Failed to onboard temple'
      
      // Handle duplicate place/deity errors - backend should handle these automatically
      if (errorMessage.includes('already exists') ||
          error.response?.data?.code === 'CANONICAL_NAME_EXISTS') {
        
        // Backend handles entity resolution automatically, so conflicts should be rare
        // If they occur, it's likely a backend issue
        if (errorMessage.includes('deity') && errorMessage.includes('already exists')) {
          errorMessage = `⚠️ Deity "${formData.mainDeity}" already exists. The backend should handle this automatically. Please try again or contact support if the issue persists.`
        } else if (errorMessage.includes('Place') || errorMessage.includes('place')) {
          const placeId = errorMessage.match(/place_[^\s]+/)?.[0] || 'this place'
          errorMessage = `⚠️ Place "${formData.placeName}" already exists (${placeId}). The backend should use the existing place. Please try again or contact support if the issue persists.`
        }
        toast.error(errorMessage, { id: 'temple-onboard', duration: 6000 })
        return
      }
      // Handle validation errors
      else if (error.response?.data?.error?.errors && error.response.data.error.errors.length > 0) {
        const validationErrors = error.response.data.error.errors.map((e: any) => 
          `${e.field || 'unknown'}: ${e.message || 'validation failed'}`
        ).join(', ')
        errorMessage = `Validation failed: ${validationErrors}`
        toast.error(errorMessage, { id: 'temple-onboard', duration: 7000 })
        console.error('Validation errors:', error.response.data.error.errors)
      }
      // Handle server errors (500, etc.)
      else if (error.response?.status >= 500) {
        const errorId = error.response?.data?.error?.details?.match(/Error ID: ([^\s]+)/)?.[1] || 
                       error.response?.data?.error?.details || 
                       'No error ID'
        errorMessage = `Server error occurred (Error ID: ${errorId}). This might be a temporary issue. Please try again or contact support if the problem persists.`
        toast.error(errorMessage, { id: 'temple-onboard', duration: 8000 })
      }
      // Generic error
      else {
        toast.error(errorMessage, { id: 'temple-onboard', duration: 5000 })
      }
      
      // Log full error details for debugging
      console.error('Full error details:', {
        message: errorMessage,
        status: error.response?.status,
        response: error.response?.data,
        errors: error.response?.data?.error?.errors,
        errorId: error.response?.data?.error?.details,
      })
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="divine-card w-full sm:max-w-3xl h-[100dvh] sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-2xl overflow-hidden flex flex-col shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-20 bg-gradient-to-r from-saffron-500 to-maroon-600 px-4 sm:px-6 py-4 flex justify-between items-center border-b border-white/20">
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-white">
            🏛️ Onboard New Temple
          </h2>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 p-2 rounded-lg transition shrink-0"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5 sm:space-y-6">
          {/* Tab Header */}
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm py-1">
            <div className="flex gap-2 p-1 rounded-lg bg-saffron-100">
            <button
              type="button"
              onClick={() => setActiveTab('search')}
              className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition ${
                activeTab === 'search'
                  ? 'bg-white text-saffron-800 shadow'
                  : 'text-saffron-700 hover:bg-saffron-50'
              }`}
            >
              Search Temple
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('onboard')}
              className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition ${
                activeTab === 'onboard'
                  ? 'bg-white text-saffron-800 shadow'
                  : 'text-saffron-700 hover:bg-saffron-50'
              }`}
            >
              Onboard New Temple
            </button>
            </div>
          </div>

          {activeTab === 'search' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-saffron-200/90 bg-gradient-to-b from-white to-saffron-50/50 p-4 sm:p-5 shadow-sm">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-divine tracking-tight">
                      Find temples nearby
                    </h3>
                    <p className="mt-1 text-sm text-saffron-700/90 leading-relaxed max-w-xl">
                      Search uses the coordinates below within a{' '}
                      <span className="font-medium text-saffron-800">5&nbsp;km</span> radius.
                      Name is optional and only narrows the list.
                    </p>
                  </div>
                </div>

                <div
                  className="mt-5 space-y-4"
                  role="group"
                  aria-labelledby="search-center-heading"
                >
                  <h4
                    id="search-center-heading"
                    className="text-xs font-semibold uppercase tracking-wider text-saffron-600"
                  >
                    Search center
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label
                        htmlFor="search-lat"
                        className="block text-sm font-medium text-saffron-800 mb-1.5"
                      >
                        Latitude
                      </label>
                      <input
                        id="search-lat"
                        type="number"
                        step="0.0000001"
                        name="searchLatitude"
                        value={searchLatitude}
                        onChange={handleSearchNumberChange}
                        className="divine-input w-full"
                        inputMode="decimal"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="search-lng"
                        className="block text-sm font-medium text-saffron-800 mb-1.5"
                      >
                        Longitude
                      </label>
                      <input
                        id="search-lng"
                        type="number"
                        step="0.0000001"
                        name="searchLongitude"
                        value={searchLongitude}
                        onChange={handleSearchNumberChange}
                        className="divine-input w-full"
                        inputMode="decimal"
                      />
                    </div>
                  </div>

                  <div className="pt-1 border-t border-saffron-200/60">
                    <p className="text-xs font-semibold uppercase tracking-wider text-saffron-600 mb-2">
                      Fill from map or device
                    </p>
                    <label htmlFor="pin-url" className="sr-only">
                      Google Maps pin or short link
                    </label>
                    <input
                      id="pin-url"
                      type="url"
                      inputMode="url"
                      autoComplete="off"
                      value={pinUrl}
                      onChange={(e) => setPinUrl(e.target.value)}
                      placeholder="Paste Google Maps pin URL (maps.google.com or goo.gl / maps.app.goo.gl)"
                      className="divine-input w-full text-sm"
                    />
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                      <button
                        type="button"
                        onClick={applyPinUrlCoordinates}
                        className="inline-flex w-full sm:w-auto min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-saffron-300 bg-white px-4 py-2.5 text-sm font-semibold text-saffron-800 shadow-sm transition hover:bg-saffron-50 hover:border-saffron-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 focus-visible:ring-offset-2"
                      >
                        <LinkIcon className="w-4 h-4 shrink-0" aria-hidden />
                        Apply pin URL
                      </button>
                      <button
                        type="button"
                        onClick={useCurrentLocation}
                        disabled={locating}
                        className="inline-flex w-full sm:w-auto min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-saffron-300 bg-white px-4 py-2.5 text-sm font-semibold text-saffron-800 shadow-sm transition hover:bg-saffron-50 hover:border-saffron-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none"
                      >
                        {locating ? (
                          <>
                            <Loader className="w-4 h-4 animate-spin shrink-0" aria-hidden />
                            Locating…
                          </>
                        ) : (
                          <>
                            <LocateFixed className="w-4 h-4 shrink-0" aria-hidden />
                            Use my location
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="rounded-xl border border-saffron-100 bg-white/90 px-4 py-3.5 sm:px-5 sm:py-4 shadow-sm"
                role="group"
                aria-labelledby="optional-name-heading"
              >
                <h4
                  id="optional-name-heading"
                  className="text-xs font-semibold uppercase tracking-wider text-saffron-600"
                >
                  Optional filter
                </h4>
                <label htmlFor="search-name" className="sr-only">
                  Filter by temple name
                </label>
                <input
                  id="search-name"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. Basavanagudi — narrows results only"
                  className="divine-input w-full mt-2.5 text-sm"
                  autoComplete="off"
                />
                <p className="mt-2 text-xs text-saffron-600 leading-snug">
                  Leave blank to list all temples in range. This does not change your search point.
                </p>
              </div>

              <div className="rounded-xl border border-saffron-200/80 bg-saffron-50/30 p-4 sm:p-5">
                <button
                  type="button"
                  onClick={searchNearby}
                  disabled={searchLoading}
                  className="group w-full min-h-[52px] flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-saffron-500 to-saffron-600 px-5 py-3.5 text-base font-semibold text-white shadow-md shadow-saffron-500/20 transition hover:from-saffron-600 hover:to-saffron-700 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron-400 focus-visible:ring-offset-2 disabled:opacity-60 disabled:pointer-events-none sm:text-[1.05rem]"
                >
                  {searchLoading ? (
                    <>
                      <Loader className="w-5 h-5 animate-spin shrink-0" aria-hidden />
                      Searching nearby…
                    </>
                  ) : (
                    <>
                      <Search
                        className="w-5 h-5 shrink-0 opacity-95 group-hover:scale-105 transition-transform"
                        aria-hidden
                      />
                      Search nearby temples
                    </>
                  )}
                </button>
                <p className="mt-3 text-center text-xs text-saffron-600">
                  Radius 5&nbsp;km · uses latitude &amp; longitude above
                </p>
              </div>

              {searchResults.length > 0 && (
                <div className="space-y-2">
                  {searchResults.slice(0, 10).map((hit) => {
                    const key = hit.templeId || hit.id || `${hit.name}-${hit.city}`
                    return (
                      <div
                        key={key}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 rounded-lg bg-white border border-saffron-100"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-divine truncate">
                            {hit.name || 'Unknown temple'}
                          </div>
                          <div className="text-sm text-saffron-700 truncate">
                            {(hit.city || hit.district || hit.state || 'Unknown location') +
                              (hit.deity ? ` • ${hit.deity}` : '')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => useSearchResult(hit)}
                          className="w-full sm:w-auto px-3 py-2 rounded-lg bg-saffron-600 text-white hover:bg-saffron-700 transition text-sm font-medium"
                        >
                          Use
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'onboard' && (
            <>

          {/* Place Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-divine mb-4">
              🗺️ Place Information
            </h3>

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                Place Name *
              </label>
              <input
                type="text"
                name="placeName"
                value={formData.placeName}
                onChange={handleInputChange}
                placeholder="e.g., Rajaji Nagar"
                className="divine-input w-full"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-saffron-700 mb-2">
                  Longitude *
                </label>
                <input
                  type="number"
                  step="0.0001"
                  name="placeLongitude"
                  value={formData.placeLongitude}
                  onChange={handleNumberChange}
                  placeholder="77.5562"
                  className="divine-input w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-saffron-700 mb-2">
                  Latitude *
                </label>
                <input
                  type="number"
                  step="0.0001"
                  name="placeLatitude"
                  value={formData.placeLatitude}
                  onChange={handleNumberChange}
                  placeholder="12.9971"
                  className="divine-input w-full"
                  required
                />
              </div>
            </div>
          </div>

          {/* Main Deity Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-divine mb-4">
              🙏 Main Deity Information
            </h3>

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                Main Deity Name *
              </label>
              <input
                type="text"
                name="mainDeity"
                value={formData.mainDeity}
                onChange={handleInputChange}
                placeholder="e.g., Shiva"
                className="divine-input w-full"
                required
              />
            </div>
          </div>

          {/* Temple Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-divine mb-4">
              🏛️ Temple Information
            </h3>

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                Temple Name *
              </label>
              <input
                type="text"
                name="templeName"
                value={formData.templeName}
                onChange={handleInputChange}
                placeholder="e.g., Aikyam"
                className="divine-input w-full"
                required
              />
            </div>
          </div>
            </>
          )}

          {/* Submit Button */}
          <div className="sticky bottom-0 z-10 bg-white/95 backdrop-blur-sm pt-3 border-t border-saffron-200">
            <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:flex-1 px-4 py-2.5 border border-saffron-300 text-saffron-700 rounded-lg hover:bg-saffron-50 transition font-medium"
            >
              Cancel
            </button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="w-full sm:flex-1 divine-button flex items-center justify-center gap-2 py-2.5 font-semibold"
            >
              {loading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  <span>Onboarding...</span>
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5" />
                  <span>Onboard Temple</span>
                </>
              )}
            </motion.button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}
