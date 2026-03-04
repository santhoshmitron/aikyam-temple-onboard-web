'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, X, Loader } from 'lucide-react'
import { templeAPI, deityAPI } from '@/lib/api'
import toast from 'react-hot-toast'

interface OnboardTempleProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

interface FormData {
  placeName: string
  placeAliases: string
  placeDescription: string
  placeLongitude: number
  placeLatitude: number
  mainDeity: string
  deityDescriptionEn: string
  deityDescriptionKn: string
  deityDescriptionHi: string
  deityIconography: string
  templeName: string
  templeNameLocal: string
  historyEn: string
  historyKn: string
  historyHi: string
}

const initialFormData: FormData = {
  placeName: '',
  placeAliases: '',
  placeDescription: '',
  placeLongitude: 77.5562,
  placeLatitude: 12.9971,
  mainDeity: '',
  deityDescriptionEn: '',
  deityDescriptionKn: '',
  deityDescriptionHi: '',
  deityIconography: '',
  templeName: '',
  templeNameLocal: '',
  historyEn: '',
  historyKn: '',
  historyHi: '',
}

export default function OnboardTemple({
  open,
  onClose,
  onSuccess,
}: OnboardTempleProps) {
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [loading, setLoading] = useState(false)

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Validate required fields
      if (!formData.placeName || !formData.mainDeity || !formData.templeName) {
        toast.error('Please fill in all required fields (Place Name, Main Deity, Temple Name)')
        setLoading(false)
        return
      }

      // Prepare the payload matching the backend DTO structure exactly
      // Backend expects full deity object (not ID) - it will handle finding/creating
      const payload = {
        place: {
          canonicalName: formData.placeName,
          aliases: formData.placeAliases
            ? formData.placeAliases.split(',').map((a) => a.trim()).filter((a) => a)
            : [],
          description: formData.placeDescription || '',
          geo: {
            type: 'Point',
            coordinates: [formData.placeLongitude, formData.placeLatitude],
          },
          countryCode: 'IN',
        },
        mainDeity: {
          // Backend expects DeityDataDto object, not ID string
          canonicalName: formData.mainDeity,
          localeNames: {
            en: [formData.mainDeity],
            kn: [formData.mainDeity],
            hi: [formData.mainDeity],
          },
          descriptions: {
            en: formData.deityDescriptionEn || '',
            kn: formData.deityDescriptionKn || '',
            hi: formData.deityDescriptionHi || '',
          },
          religion: 'Hinduism',
          tradition: 'Shaivism',
          isSupremeDeity: true,
          iconography: formData.deityIconography
            ? formData.deityIconography.split(',').map((i) => i.trim()).filter((i) => i)
            : [],
        },
        temple: {
          canonicalName: formData.templeName,
          // Backend expects localeNames as Map<String, List<String>>, not names object
          localeNames: {
            en: [formData.templeName],
            kn: formData.templeNameLocal ? [formData.templeNameLocal] : [formData.templeName],
            hi: [formData.templeName],
          },
        },
        templeProfile: {
          // Backend expects names as Map<String, String> (en, kn, hi), not {official, local}
          names: {
            en: formData.templeName,
            kn: formData.templeNameLocal || formData.templeName,
            hi: formData.templeName,
          },
          history: {
            en: formData.historyEn || '',
            kn: formData.historyKn || '',
            hi: formData.historyHi || '',
          },
          verified: true,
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
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="divine-card max-w-2xl w-full max-h-[90vh] overflow-y-auto my-8"
      >
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-saffron-500 to-maroon-600 p-6 flex justify-between items-center rounded-t-lg">
          <h2 className="text-2xl font-serif font-bold text-white">
            🏛️ Onboard New Temple
          </h2>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 p-2 rounded-lg transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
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

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                Place Aliases (comma separated)
              </label>
              <input
                type="text"
                name="placeAliases"
                value={formData.placeAliases}
                onChange={handleInputChange}
                placeholder="e.g., Kote Venkataramana Temple Area"
                className="divine-input w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                Place Description
              </label>
              <textarea
                name="placeDescription"
                value={formData.placeDescription}
                onChange={handleInputChange}
                placeholder="Describe this sacred place..."
                rows={3}
                className="divine-input w-full resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-saffron-700 mb-2">
                  Longitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  name="placeLongitude"
                  value={formData.placeLongitude}
                  onChange={handleNumberChange}
                  placeholder="77.5562"
                  className="divine-input w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-saffron-700 mb-2">
                  Latitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  name="placeLatitude"
                  value={formData.placeLatitude}
                  onChange={handleNumberChange}
                  placeholder="12.9971"
                  className="divine-input w-full"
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

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                Deity Description (English)
              </label>
              <textarea
                name="deityDescriptionEn"
                value={formData.deityDescriptionEn}
                onChange={handleInputChange}
                placeholder="Describe the main deity in English..."
                rows={2}
                className="divine-input w-full resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                Deity Description (Kannada)
              </label>
              <textarea
                name="deityDescriptionKn"
                value={formData.deityDescriptionKn}
                onChange={handleInputChange}
                placeholder="Describe the main deity in Kannada..."
                rows={2}
                className="divine-input w-full resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                Deity Description (Hindi)
              </label>
              <textarea
                name="deityDescriptionHi"
                value={formData.deityDescriptionHi}
                onChange={handleInputChange}
                placeholder="Describe the main deity in Hindi..."
                rows={2}
                className="divine-input w-full resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                Iconography (comma separated)
              </label>
              <input
                type="text"
                name="deityIconography"
                value={formData.deityIconography}
                onChange={handleInputChange}
                placeholder="e.g., Shiva Linga, Trishula, Nandi"
                className="divine-input w-full"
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

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                Temple Name (Local)
              </label>
              <input
                type="text"
                name="templeNameLocal"
                value={formData.templeNameLocal}
                onChange={handleInputChange}
                placeholder="e.g., Aikyam Devasthana"
                className="divine-input w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                History (English)
              </label>
              <textarea
                name="historyEn"
                value={formData.historyEn}
                onChange={handleInputChange}
                placeholder="Share the history of this temple in English..."
                rows={3}
                className="divine-input w-full resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                History (Kannada)
              </label>
              <textarea
                name="historyKn"
                value={formData.historyKn}
                onChange={handleInputChange}
                placeholder="Share the history of this temple in Kannada..."
                rows={3}
                className="divine-input w-full resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-saffron-700 mb-2">
                History (Hindi)
              </label>
              <textarea
                name="historyHi"
                value={formData.historyHi}
                onChange={handleInputChange}
                placeholder="Share the history of this temple in Hindi..."
                rows={3}
                className="divine-input w-full resize-none"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4 pt-6 border-t border-saffron-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-saffron-300 text-saffron-700 rounded-lg hover:bg-saffron-50 transition"
            >
              Cancel
            </button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="flex-1 divine-button flex items-center justify-center gap-2"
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
        </form>
      </motion.div>
    </motion.div>
  )
}
