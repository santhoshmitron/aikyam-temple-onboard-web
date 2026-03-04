'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  X,
  MapPin,
  Phone,
  Globe,
  Mail,
  Clock,
  Users,
  Calendar,
  Loader,
  Edit,
  Save,
} from 'lucide-react'
import { templeAPI } from '@/lib/api'
import toast from 'react-hot-toast'

interface TempleProfileProps {
  templeId: string
  open: boolean
  onClose: () => void
}

interface DeityInfo {
  deityId?: string
  role?: string
}

interface TempleData {
  id: string
  templeId: string
  names?: {
    en?: string
    kn?: string
    hi?: string
  }
  history?: Record<string, string>
  placeId?: string
  address?: {
    countryCode?: string
    village?: string | null
    area?: string | null
    town?: string | null
    city?: string | null
    district?: string | null
    stateCode?: string | null
    pincode?: string | null
  }
  deities?: DeityInfo[]
  lastUpdatedAt?: string
  establishment?: {
    year?: number | null
    foundedBy?: string | null
  }
  timings?: {
    darshan?: {
      morning?: { open: string; close: string }
      evening?: { open: string; close: string }
    }
    specialDays?: Record<string, { open: string; close: string }>
  }
  website?: {
    official?: string | null
    donation?: string | null
  }
  helplines?: Array<{
    type: string
    phone: string | null
    language?: string[]
  }>
  email?: string | null
  verified?: boolean
  assets?: {
    avatarAssetId?: string
  }
}

export default function TempleProfile({
  templeId,
  open,
  onClose,
}: TempleProfileProps) {
  const [templeData, setTempleData] = useState<TempleData | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editData, setEditData] = useState<TempleData | null>(null)

  useEffect(() => {
    if (open && templeId) {
      fetchTempleProfile()
    }
  }, [open, templeId])

  const fetchTempleProfile = async () => {
    try {
      setLoading(true)
      console.log(`📍 Fetching temple profile for: ${templeId}`)
      const response = await templeAPI.getTempleProfile(templeId)
      console.log('✅ Temple profile response:', response.data)

      if (response.data.success && response.data.data) {
        setTempleData(response.data.data)
        setEditData(JSON.parse(JSON.stringify(response.data.data))) // Deep copy
      } else {
        toast.error('Failed to load temple profile')
      }
    } catch (error: any) {
      console.error('❌ Error fetching temple profile:', error)
      toast.error(
        error.response?.data?.message || 'Failed to fetch temple profile'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!editData) return
    
    try {
      setSaving(true)
      const response = await templeAPI.updateTempleProfile(templeId, editData)
      
      if (response.data.success) {
        toast.success('Temple profile updated successfully!')
        setTempleData(editData)
        setIsEditing(false)
        await fetchTempleProfile()
      } else {
        toast.error(response.data.message || 'Failed to update temple profile')
      }
    } catch (error: any) {
      console.error('❌ Error updating temple profile:', error)
      toast.error(
        error.response?.data?.message || 'Failed to update temple profile'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setEditData(templeData ? JSON.parse(JSON.stringify(templeData)) : null)
    setIsEditing(false)
  }

  const updateField = (path: string[], value: any) => {
    if (!editData) return
    const newData = JSON.parse(JSON.stringify(editData))
    let current: any = newData
    for (let i = 0; i < path.length - 1; i++) {
      if (!current[path[i]]) {
        current[path[i]] = {}
      }
      current = current[path[i]]
    }
    current[path[path.length - 1]] = value
    setEditData(newData)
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
        className="divine-card max-w-4xl w-full max-h-[90vh] overflow-y-auto my-8"
      >
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-saffron-500 to-maroon-600 p-6 flex justify-between items-center rounded-t-lg z-10">
          <h2 className="text-2xl font-serif font-bold text-white">
            🏛️ Temple Profile {isEditing && '(Editing)'}
          </h2>
          <div className="flex gap-2">
            {!isEditing && templeData && (
              <button
                onClick={() => setIsEditing(true)}
                className="text-white hover:bg-white/20 p-2 rounded-lg transition flex items-center gap-2"
              >
                <Edit className="w-5 h-5" />
                <span>Edit</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 p-2 rounded-lg transition"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-saffron-500 border-t-transparent" />
          </div>
        ) : (isEditing && editData) ? (
          /* Edit Form */
          <div className="p-6 space-y-6">
            {/* Names */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-divine">Temple Names</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Name (English)
                  </label>
                  <input
                    type="text"
                    value={editData.names?.en || ''}
                    onChange={(e) => updateField(['names', 'en'], e.target.value)}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Name (Kannada)
                  </label>
                  <input
                    type="text"
                    value={editData.names?.kn || ''}
                    onChange={(e) => updateField(['names', 'kn'], e.target.value)}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Name (Hindi)
                  </label>
                  <input
                    type="text"
                    value={editData.names?.hi || ''}
                    onChange={(e) => updateField(['names', 'hi'], e.target.value)}
                    className="divine-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* History */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-divine">History</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    History (English)
                  </label>
                  <textarea
                    value={editData.history?.en || ''}
                    onChange={(e) => updateField(['history', 'en'], e.target.value)}
                    rows={3}
                    className="divine-input w-full resize-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    History (Kannada)
                  </label>
                  <textarea
                    value={editData.history?.kn || ''}
                    onChange={(e) => updateField(['history', 'kn'], e.target.value)}
                    rows={3}
                    className="divine-input w-full resize-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    History (Hindi)
                  </label>
                  <textarea
                    value={editData.history?.hi || ''}
                    onChange={(e) => updateField(['history', 'hi'], e.target.value)}
                    rows={3}
                    className="divine-input w-full resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Establishment */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-divine">Establishment</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Year Established
                  </label>
                  <input
                    type="number"
                    value={editData.establishment?.year || ''}
                    onChange={(e) => updateField(['establishment', 'year'], e.target.value ? parseInt(e.target.value) : null)}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Founded By
                  </label>
                  <input
                    type="text"
                    value={editData.establishment?.foundedBy || ''}
                    onChange={(e) => updateField(['establishment', 'foundedBy'], e.target.value || null)}
                    className="divine-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Timings */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-divine">Darshan Timings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Morning Open
                  </label>
                  <input
                    type="time"
                    value={editData.timings?.darshan?.morning?.open || ''}
                    onChange={(e) => {
                      const timings = editData.timings || {}
                      const darshan = timings.darshan || {}
                      const morning = darshan.morning || {}
                      updateField(['timings', 'darshan', 'morning'], { ...morning, open: e.target.value })
                    }}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Morning Close
                  </label>
                  <input
                    type="time"
                    value={editData.timings?.darshan?.morning?.close || ''}
                    onChange={(e) => {
                      const timings = editData.timings || {}
                      const darshan = timings.darshan || {}
                      const morning = darshan.morning || {}
                      updateField(['timings', 'darshan', 'morning'], { ...morning, close: e.target.value })
                    }}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Evening Open
                  </label>
                  <input
                    type="time"
                    value={editData.timings?.darshan?.evening?.open || ''}
                    onChange={(e) => {
                      const timings = editData.timings || {}
                      const darshan = timings.darshan || {}
                      const evening = darshan.evening || {}
                      updateField(['timings', 'darshan', 'evening'], { ...evening, open: e.target.value })
                    }}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Evening Close
                  </label>
                  <input
                    type="time"
                    value={editData.timings?.darshan?.evening?.close || ''}
                    onChange={(e) => {
                      const timings = editData.timings || {}
                      const darshan = timings.darshan || {}
                      const evening = darshan.evening || {}
                      updateField(['timings', 'darshan', 'evening'], { ...evening, close: e.target.value })
                    }}
                    className="divine-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-divine">Address</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Village
                  </label>
                  <input
                    type="text"
                    value={editData.address?.village || ''}
                    onChange={(e) => updateField(['address', 'village'], e.target.value || null)}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Area
                  </label>
                  <input
                    type="text"
                    value={editData.address?.area || ''}
                    onChange={(e) => updateField(['address', 'area'], e.target.value || null)}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Town
                  </label>
                  <input
                    type="text"
                    value={editData.address?.town || ''}
                    onChange={(e) => updateField(['address', 'town'], e.target.value || null)}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    City
                  </label>
                  <input
                    type="text"
                    value={editData.address?.city || ''}
                    onChange={(e) => updateField(['address', 'city'], e.target.value || null)}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    District
                  </label>
                  <input
                    type="text"
                    value={editData.address?.district || ''}
                    onChange={(e) => updateField(['address', 'district'], e.target.value || null)}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    State Code
                  </label>
                  <input
                    type="text"
                    value={editData.address?.stateCode || ''}
                    onChange={(e) => updateField(['address', 'stateCode'], e.target.value || null)}
                    className="divine-input w-full"
                    maxLength={2}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={editData.address?.pincode || ''}
                    onChange={(e) => updateField(['address', 'pincode'], e.target.value || null)}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Country Code
                  </label>
                  <input
                    type="text"
                    value={editData.address?.countryCode || 'IN'}
                    onChange={(e) => updateField(['address', 'countryCode'], e.target.value)}
                    className="divine-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Contact */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-divine">Contact Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={editData.email || ''}
                    onChange={(e) => updateField(['email'], e.target.value || null)}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Official Website
                  </label>
                  <input
                    type="url"
                    value={editData.website?.official || ''}
                    onChange={(e) => {
                      const website = editData.website || {}
                      updateField(['website'], { ...website, official: e.target.value || null })
                    }}
                    className="divine-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-saffron-700 mb-2">
                    Donation Website
                  </label>
                  <input
                    type="url"
                    value={editData.website?.donation || ''}
                    onChange={(e) => {
                      const website = editData.website || {}
                      updateField(['website'], { ...website, donation: e.target.value || null })
                    }}
                    className="divine-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Helplines */}
            {editData.helplines && editData.helplines.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-divine">Helplines</h3>
                {editData.helplines.map((helpline, idx) => (
                  <div key={idx} className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-saffron-50 rounded-lg">
                    <div>
                      <label className="block text-sm font-medium text-saffron-700 mb-2">
                        Type
                      </label>
                      <input
                        type="text"
                        value={helpline.type || ''}
                        onChange={(e) => {
                          const newHelplines = [...(editData.helplines || [])]
                          newHelplines[idx] = { ...helpline, type: e.target.value }
                          updateField(['helplines'], newHelplines)
                        }}
                        className="divine-input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-saffron-700 mb-2">
                        Phone
                      </label>
                      <input
                        type="tel"
                        value={helpline.phone || ''}
                        onChange={(e) => {
                          const newHelplines = [...(editData.helplines || [])]
                          newHelplines[idx] = { ...helpline, phone: e.target.value || null }
                          updateField(['helplines'], newHelplines)
                        }}
                        className="divine-input w-full"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4 pt-4 border-t border-saffron-200">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleCancel}
                disabled={saving}
                className="flex-1 px-4 py-2 border border-saffron-300 text-saffron-700 rounded-lg hover:bg-saffron-50 transition"
              >
                Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSave}
                disabled={saving}
                className="flex-1 divine-button flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    <span>Save Changes</span>
                  </>
                )}
              </motion.button>
            </div>
          </div>
        ) : templeData ? (
          /* View Mode */
          <div className="p-6 space-y-6">
            {/* Temple Name and Basic Info */}
            <div>
              <h3 className="text-3xl font-serif font-bold text-divine mb-2">
                {templeData.names?.en || templeData.names?.kn || templeData.names?.hi || templeId}
              </h3>
              {templeData.names && (
                <div className="text-saffron-600 text-sm space-y-1">
                  {templeData.names.kn && <p>Kannada: {templeData.names.kn}</p>}
                  {templeData.names.hi && <p>Hindi: {templeData.names.hi}</p>}
                </div>
              )}
              {templeData.establishment && (
                <p className="text-saffron-600 text-sm mt-2">
                  Established: {templeData.establishment.year || 'Unknown'}
                  {templeData.establishment.foundedBy &&
                    ` • Founded by ${templeData.establishment.foundedBy}`}
                </p>
              )}
              {templeData.verified && (
                <span className="inline-block mt-2 bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium">
                  ✓ Verified
                </span>
              )}
            </div>

            {/* History */}
            {templeData.history && (
              <div>
                <h4 className="text-lg font-semibold text-divine mb-2">
                  📖 History
                </h4>
                <div className="space-y-3">
                  {templeData.history.en && (
                    <div>
                      <p className="text-xs text-saffron-500 mb-1">English:</p>
                      <p className="text-saffron-700 leading-relaxed">{templeData.history.en}</p>
                    </div>
                  )}
                  {templeData.history.kn && (
                    <div>
                      <p className="text-xs text-saffron-500 mb-1">Kannada:</p>
                      <p className="text-saffron-700 leading-relaxed">{templeData.history.kn}</p>
                    </div>
                  )}
                  {templeData.history.hi && (
                    <div>
                      <p className="text-xs text-saffron-500 mb-1">Hindi:</p>
                      <p className="text-saffron-700 leading-relaxed">{templeData.history.hi}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Deities */}
            {templeData.deities && templeData.deities.length > 0 && (
              <div>
                <h4 className="text-lg font-semibold text-divine mb-3">
                  🙏 Deities
                </h4>
                <div className="flex flex-wrap gap-2">
                  {templeData.deities.map((deity, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-gradient-to-r from-saffron-100 to-maroon-100 px-4 py-2 rounded-lg border border-saffron-300"
                    >
                      <span className="text-saffron-800 font-medium">
                        {deity.role === 'primary' ? '⭐ ' : ''}
                        {deity.deityId}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Darshan Timings */}
            {templeData.timings?.darshan && (
              <div>
                <h4 className="text-lg font-semibold text-divine mb-3">
                  ⏰ Darshan Timings
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {templeData.timings.darshan.morning && (
                    <div className="bg-saffron-50 p-4 rounded-lg border border-saffron-200">
                      <h5 className="flex items-center gap-2 font-semibold text-saffron-700 mb-2">
                        <Clock className="w-5 h-5" />
                        Morning Darshan
                      </h5>
                      <p className="text-saffron-600">
                        {templeData.timings.darshan.morning.open} -{' '}
                        {templeData.timings.darshan.morning.close}
                      </p>
                    </div>
                  )}

                  {templeData.timings.darshan.evening && (
                    <div className="bg-maroon-50 p-4 rounded-lg border border-maroon-200">
                      <h5 className="flex items-center gap-2 font-semibold text-maroon-700 mb-2">
                        <Clock className="w-5 h-5" />
                        Evening Darshan
                      </h5>
                      <p className="text-maroon-600">
                        {templeData.timings.darshan.evening.open} -{' '}
                        {templeData.timings.darshan.evening.close}
                      </p>
                    </div>
                  )}
                </div>
                
                {/* Special Days */}
                {templeData.timings.specialDays && Object.keys(templeData.timings.specialDays).length > 0 && (
                  <div className="mt-4">
                    <h5 className="font-semibold text-divine mb-2">Special Days</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {Object.entries(templeData.timings.specialDays).map(([day, timing]) => (
                        <div key={day} className="bg-saffron-100 p-3 rounded-lg border border-saffron-200">
                          <p className="font-medium text-saffron-800">{day}</p>
                          <p className="text-sm text-saffron-600">
                            {timing.open} - {timing.close}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Contact Information */}
            <div>
              <h4 className="text-lg font-semibold text-divine mb-3">
                📞 Contact Information
              </h4>
              <div className="space-y-2">
                {templeData.address && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-saffron-600 flex-shrink-0 mt-1" />
                    <div className="text-saffron-700">
                      {templeData.address.village && <p>Village: {templeData.address.village}</p>}
                      {templeData.address.area && <p>Area: {templeData.address.area}</p>}
                      {templeData.address.town && <p>Town: {templeData.address.town}</p>}
                      {templeData.address.city && (
                        <p>
                          {templeData.address.city}
                          {templeData.address.district && `, ${templeData.address.district}`}
                        </p>
                      )}
                      {templeData.address.stateCode && (
                        <p>
                          {templeData.address.stateCode}
                          {templeData.address.pincode && ` - ${templeData.address.pincode}`}
                        </p>
                      )}
                      {templeData.address.countryCode && (
                        <p>Country: {templeData.address.countryCode}</p>
                      )}
                    </div>
                  </div>
                )}

                {templeData.helplines && templeData.helplines.length > 0 && (
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-saffron-600 flex-shrink-0" />
                    <div className="text-saffron-700">
                      {templeData.helplines.map((helpline, idx) => (
                        <p key={idx}>
                          {helpline.type}: {helpline.phone || 'N/A'}
                          {helpline.language && helpline.language.length > 0 && (
                            <span className="text-xs text-saffron-500 ml-2">
                              ({helpline.language.join(', ')})
                            </span>
                          )}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {templeData.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-saffron-600 flex-shrink-0" />
                    <a
                      href={`mailto:${templeData.email}`}
                      className="text-saffron-700 hover:underline"
                    >
                      {templeData.email}
                    </a>
                  </div>
                )}

                {templeData.website?.official && (
                  <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5 text-saffron-600 flex-shrink-0" />
                    <a
                      href={templeData.website.official}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-saffron-700 hover:underline truncate"
                    >
                      {templeData.website.official}
                    </a>
                  </div>
                )}

                {templeData.website?.donation && (
                  <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5 text-saffron-600 flex-shrink-0" />
                    <a
                      href={templeData.website.donation}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-saffron-700 hover:underline truncate"
                    >
                      Donation: {templeData.website.donation}
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Place ID */}
            {templeData.placeId && (
              <div className="text-xs text-saffron-500">
                Place ID: {templeData.placeId}
              </div>
            )}

            {/* Last Updated */}
            {templeData.lastUpdatedAt && (
              <div className="text-xs text-saffron-500 border-t border-saffron-200 pt-4">
                Last updated:{' '}
                {new Date(templeData.lastUpdatedAt).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            )}

            {/* Close Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="w-full divine-button mt-4"
            >
              Close
            </motion.button>
          </div>
        ) : (
          <div className="p-6 text-center">
            <p className="text-saffron-600">Unable to load temple profile</p>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="divine-button mt-4 w-full"
            >
              Close
            </motion.button>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}
