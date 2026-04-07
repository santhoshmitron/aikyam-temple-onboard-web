import axios from 'axios'
import snakecaseKeys from 'snakecase-keys'
import camelcaseKeys from 'camelcase-keys'
import { debugAPI } from './debug-api'
import { clearStoredAuth, getStoredAuth, persistAuth } from './auth'
import { getPublicApiBaseUrl } from './env'

// Browser: same-origin proxy. Server: direct API base from NEXT_PUBLIC_API_URL (see lib/env.ts).
const API_BASE_URL =
  typeof window !== 'undefined' ? '/api/proxy' : getPublicApiBaseUrl()

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    if (typeof window === 'undefined') {
      return config
    }

    const { token } = getStoredAuth()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Convert to snake_case (except endpoints where backend expects camelCase Jackson DTOs)
    const skipSnakeCase =
      config.url?.includes('/auth/') ||
      config.url?.includes('/entities/deities') ||
      config.url?.includes('/onboard/') ||
      config.url?.includes('/profile/avatar') ||
      config.url?.includes('/profile/banner')

    if (config.data && typeof config.data === 'object' && !skipSnakeCase) {
      config.data = snakecaseKeys(config.data, { deep: true })
    }

    if (config.params && typeof config.params === 'object') {
      config.params = snakecaseKeys(config.params, { deep: true })
    }

    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor
api.interceptors.response.use(
  (response) => {
    try {
      // Only convert if data exists and is an object
      if (response && response.data && typeof response.data === 'object' && !Array.isArray(response.data)) {
        try {
          response.data = camelcaseKeys(response.data, { deep: true })
        } catch (convertError) {
          console.warn('Failed to convert response keys, using original:', convertError)
          // Keep original response if conversion fails
        }
      }
      return response
    } catch (error) {
      console.error('Error in response interceptor:', error)
      // Return original response if anything fails
      return response
    }
  },
  (error) => {
    // Handle network errors (CORS, connection issues, etc.)
    if (!error.response) {
      console.error('Network Error:', error.message)
      // This could be a CORS issue or connection problem
      return Promise.reject({
        ...error,
        message: error.message || 'Network error. Please check CORS settings or server connection.',
        isNetworkError: true
      })
    }

    if (error.response?.status === 401) {
      clearStoredAuth()
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    }

    if (error.response?.data && typeof error.response.data === 'object') {
      try {
        error.response.data = camelcaseKeys(error.response.data, { deep: true })
      } catch (e) {
        console.error('Error converting error response:', e)
      }
    }

    return Promise.reject(error)
  }
)

// Auth APIs - Updated to match backend endpoints
export const authAPI = {
  requestOTP: async (phoneNumber: string, countryCode: string = '+91') => {
    const cleanPhone = phoneNumber.replace(/\D/g, '')
    if (cleanPhone.length !== 10) {
      throw new Error('Phone number must be exactly 10 digits')
    }

    const payload = {
      provider: 'phone',
      value: cleanPhone, // API expects just the phone number without country code
    }

    debugAPI.logRequest('/auth/otp/request', payload)
    try {
      const response = await api.post('/auth/otp/request', payload)
      debugAPI.logResponse('/auth/otp/request', response.data)
      console.log('✅ Full response:', response)
      return response
    } catch (error: any) {
      console.error('❌ Request OTP Error Details:', {
        message: error.message,
        code: error.code,
        response: error.response,
        config: error.config
      })
      throw error
    }
  },

  verifyOTP: async (phoneNumber: string, otpCode: string, countryCode: string = '+91') => {
    const cleanPhone = phoneNumber.replace(/\D/g, '')
    if (cleanPhone.length !== 10) {
      throw new Error('Phone number must be exactly 10 digits')
    }

    const payload = {
      provider: 'phone',
      value: cleanPhone, // API expects just the phone number without country code
      otp: otpCode,
      deviceId: 'device-123',
      deviceType: 'POSTMAN',
      appVersion: '1.0.0',
    }

    debugAPI.logRequest('/auth/otp/verify', payload)
    const response = await api.post('/auth/otp/verify', payload)
    debugAPI.logResponse('/auth/otp/verify', response.data)

    if (response.data.success && response.data.data) {
      const { accessToken, user } = response.data.data
      persistAuth(user, accessToken)
    }

    return response
  },
}

// Temple APIs
export const templeAPI = {
  listTemples: async (params: { status?: string; page?: number; size?: number }) => {
    const queryParams = new URLSearchParams()
    if (params.status) queryParams.append('status', params.status)
    if (params.page !== undefined) queryParams.append('page', params.page.toString())
    if (params.size !== undefined) queryParams.append('size', params.size.toString())

    const url = `/entities/temples${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
    debugAPI.logRequest(url, params)
    const response = await api.get(url)
    debugAPI.logResponse(url, response.data)
    return response
  },

  getTempleProfile: async (templeId: string) => {
    const url = `/temples/${templeId}/profile`
    debugAPI.logRequest(url, { templeId })
    const response = await api.get(url)
    debugAPI.logResponse(url, response.data)
    return response
  },

  updateTempleProfile: async (templeId: string, payload: any) => {
    const url = `/temples/${templeId}/profile`
    debugAPI.logRequest(url, { templeId, payload })
    const response = await api.put(url, payload)
    debugAPI.logResponse(url, response.data)
    return response
  },

  /** PUT body: { avatarAssetId } — omit or null clears avatar (server). */
  updateTempleProfileAvatar: async (
    templeId: string,
    payload: { avatarAssetId: string | null }
  ) => {
    const url = `/temples/${templeId}/profile/avatar`
    debugAPI.logRequest(url, { templeId, payload })
    const response = await api.put(url, payload)
    debugAPI.logResponse(url, response.data)
    return response
  },

  /** PATCH body: { bannerAssetId } — empty string clears banner (server). */
  updateTempleProfileBanner: async (
    templeId: string,
    payload: { bannerAssetId: string }
  ) => {
    const url = `/temples/${templeId}/profile/banner`
    debugAPI.logRequest(url, { templeId, payload })
    const response = await api.patch(url, payload)
    debugAPI.logResponse(url, response.data)
    return response
  },

  onboardTemple: async (payload: any) => {
    debugAPI.logRequest('/onboard/temple', payload)
    try {
      const response = await api.post('/onboard/temple', payload)
      debugAPI.logResponse('/onboard/temple', response.data)
      return response
    } catch (error: any) {
      console.error('❌ Onboard Temple Error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        errors: error.response?.data?.error?.errors,
      })
      throw error
    }
  },
}

// Deity APIs
export const deityAPI = {
  listDeities: async (params: { page?: number; size?: number; canonicalName?: string } = {}) => {
    const queryParams = new URLSearchParams()
    if (params.page !== undefined) queryParams.append('page', params.page.toString())
    if (params.size !== undefined) queryParams.append('size', params.size.toString())
    if (params.canonicalName) queryParams.append('canonicalName', params.canonicalName)

    const url = `/entities/deities${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
    debugAPI.logRequest(url, params)
    const response = await api.get(url)
    debugAPI.logResponse(url, response.data)
    return response
  },

  createDeity: async (payload: any) => {
    debugAPI.logRequest('/entities/deities', payload)
    try {
      const response = await api.post('/entities/deities', payload)
      debugAPI.logResponse('/entities/deities', response.data)
      return response
    } catch (error: any) {
      console.error('❌ Create Deity Error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        errors: error.response?.data?.error?.errors,
      })
      throw error
    }
  },

  findOrCreateDeity: async (deityData: {
    canonicalName: string
    localeNames: { en: string[]; kn?: string[]; hi?: string[] }
    descriptions: { en?: string; kn?: string; hi?: string }
    religion: string
    tradition: string
    isSupremeDeity: boolean
    iconography?: string[]
  }) => {
    try {
      const searchName = deityData.canonicalName.trim().toLowerCase()

      // First, try to find existing deity by canonical name (case-insensitive search)
      // Get a larger list to search through
      const searchResponse = await deityAPI.listDeities({
        size: 100 // Get more results for better matching
      })

      if (searchResponse.data.success && searchResponse.data.data?.content) {
        // Try exact match first (case-insensitive)
        let existingDeity = searchResponse.data.data.content.find(
          (d: any) => {
            const deityName = (d.names?.canonical || d.canonicalName || '').toLowerCase().trim()
            return deityName === searchName
          }
        )

        // If no exact match, try partial match (contains)
        if (!existingDeity) {
          existingDeity = searchResponse.data.data.content.find(
            (d: any) => {
              const deityName = (d.names?.canonical || d.canonicalName || '').toLowerCase().trim()
              // Check if either name contains the other
              return deityName.includes(searchName) || searchName.includes(deityName)
            }
          )
        }

        if (existingDeity) {
          const deityId = existingDeity.id || existingDeity.deityId
          console.log(`✅ Found existing deity: ${deityId} (${existingDeity.names?.canonical || existingDeity.canonicalName})`)
          return deityId
        }
      }

      // Deity not found, try to create it
      console.log(`🆕 Creating new deity: ${deityData.canonicalName}`)

      // Ensure canonicalName is not empty
      if (!deityData.canonicalName || deityData.canonicalName.trim() === '') {
        throw new Error('Deity canonical name is required')
      }

      const createPayload = {
        canonicalName: deityData.canonicalName.trim(),
        localeNames: deityData.localeNames || {
          en: [deityData.canonicalName],
          kn: [deityData.canonicalName],
          hi: [deityData.canonicalName],
        },
        descriptions: deityData.descriptions || {},
        religion: (deityData.religion || 'Hinduism').toUpperCase(),
        tradition: (deityData.tradition || 'Shaivism').toUpperCase(),
        isSupremeDeity: deityData.isSupremeDeity ?? true,
        formOf: null,
        consort: [],
        iconography: deityData.iconography || [],
        status: 'ACTIVE',
      }

      console.log('Deity creation payload:', createPayload)

      try {
        const createResponse = await deityAPI.createDeity(createPayload)

        if (createResponse.data.success && createResponse.data.data) {
          const deityId = createResponse.data.data.id ||
            createResponse.data.data.deityId ||
            createResponse.data.data
          console.log(`✅ Created deity: ${deityId}`)
          return deityId
        } else {
          throw new Error(createResponse.data.message || 'Failed to create deity')
        }
      } catch (createError: any) {
        // If creation fails with "already exists" error (409), search again and use existing
        if (createError.response?.status === 409 ||
          createError.response?.data?.message?.includes('already exists') ||
          createError.response?.data?.code === 'CANONICAL_NAME_EXISTS') {
          console.log('⚠️ Deity creation failed - entity already exists, searching for it...')

          // Search again with a broader query
          const retrySearch = await deityAPI.listDeities({ size: 100 })
          if (retrySearch.data.success && retrySearch.data.data?.content) {
            const existingDeity = retrySearch.data.data.content.find(
              (d: any) => {
                const deityName = (d.names?.canonical || d.canonicalName || '').toLowerCase().trim()
                return deityName === searchName || deityName.includes(searchName) || searchName.includes(deityName)
              }
            )

            if (existingDeity) {
              const deityId = existingDeity.id || existingDeity.deityId
              console.log(`✅ Found existing deity after conflict: ${deityId}`)
              return deityId
            }
          }

          // If still not found, throw the original error
          throw createError
        }
        throw createError
      }
    } catch (error: any) {
      console.error('❌ Error finding/creating deity:', error)
      if (error.response?.data) {
        console.error('Error response:', error.response.data)
      }
      throw error
    }
  },
}

export default api
