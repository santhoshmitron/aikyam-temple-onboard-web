'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  X,
  MapPin,
  Phone,
  Globe,
  Mail,
  Clock,
  Loader,
  Edit,
  Save,
  ImageIcon,
  LayoutTemplate,
  Sparkles,
  Trash2,
  Building2,
  Upload,
} from 'lucide-react'
import { templeAPI } from '@/lib/api'
import { uploadImageThroughPresign } from '@/lib/media-image-upload'
import {
  normalizeTempleProfileAssets,
  resolveTempleProfileImageUrl,
} from '@/lib/temple-media'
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

interface ProfileMediaAsset {
  assetId?: string
  variants?: Record<string, string>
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
    avatar?: ProfileMediaAsset
    banner?: ProfileMediaAsset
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
  const [avatarAssetDraft, setAvatarAssetDraft] = useState('')
  const [bannerAssetDraft, setBannerAssetDraft] = useState('')
  const [savingAvatar, setSavingAvatar] = useState(false)
  const [savingBanner, setSavingBanner] = useState(false)
  const [uploadingAvatarImage, setUploadingAvatarImage] = useState(false)
  const [uploadingBannerImage, setUploadingBannerImage] = useState(false)
  const avatarFileInputRef = useRef<HTMLInputElement>(null)
  const bannerFileInputRef = useRef<HTMLInputElement>(null)
  const isEditingRef = useRef(false)

  useEffect(() => {
    isEditingRef.current = isEditing
  }, [isEditing])

  useEffect(() => {
    setEditData(null)
    setIsEditing(false)
    setAvatarAssetDraft('')
    setBannerAssetDraft('')
  }, [templeId])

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
        const data = response.data.data as TempleData
        const normalizedAssets = normalizeTempleProfileAssets(data.assets)
        if (normalizedAssets) {
          data.assets = normalizedAssets as TempleData['assets']
        }
        setTempleData(data)
        setEditData((prev) => {
          if (!prev || prev.templeId !== data.templeId) {
            return JSON.parse(JSON.stringify(data)) as TempleData
          }
          if (isEditingRef.current) {
            return {
              ...prev,
              assets: data.assets,
              lastUpdatedAt: data.lastUpdatedAt,
            }
          }
          return JSON.parse(JSON.stringify(data)) as TempleData
        })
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
      const trimmedAvatar = avatarAssetDraft.trim()
      const trimmedBanner = bannerAssetDraft.trim()

      await templeAPI.updateTempleProfileAvatar(templeId, {
        avatarAssetId: trimmedAvatar.length > 0 ? trimmedAvatar : null,
      })
      await templeAPI.updateTempleProfileBanner(templeId, {
        bannerAssetId: trimmedBanner,
      })

      const { assets: _omitAssets, ...profileFields } = editData
      const response = await templeAPI.updateTempleProfile(templeId, profileFields)

      if (response.data.success) {
        toast.success('Temple profile updated successfully!')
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
    if (templeData) {
      setAvatarAssetDraft(templeData.assets?.avatar?.assetId?.trim() ?? '')
      setBannerAssetDraft(templeData.assets?.banner?.assetId?.trim() ?? '')
    }
    setIsEditing(false)
  }

  const beginEditing = () => {
    if (templeData) {
      setAvatarAssetDraft(templeData.assets?.avatar?.assetId?.trim() ?? '')
      setBannerAssetDraft(templeData.assets?.banner?.assetId?.trim() ?? '')
    }
    setIsEditing(true)
  }

  const handleSaveAvatarOnly = async () => {
    try {
      setSavingAvatar(true)
      const trimmed = avatarAssetDraft.trim()
      const res = await templeAPI.updateTempleProfileAvatar(templeId, {
        avatarAssetId: trimmed.length > 0 ? trimmed : null,
      })
      if (res.data.success) {
        toast.success(trimmed ? 'Profile photo updated' : 'Profile photo removed')
        await fetchTempleProfile()
      } else {
        toast.error(res.data.message || 'Could not update profile photo')
      }
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || 'Could not update profile photo'
      )
    } finally {
      setSavingAvatar(false)
    }
  }

  const handleSaveBannerOnly = async () => {
    try {
      setSavingBanner(true)
      const trimmed = bannerAssetDraft.trim()
      const res = await templeAPI.updateTempleProfileBanner(templeId, {
        bannerAssetId: trimmed,
      })
      if (res.data.success) {
        toast.success(trimmed ? 'Cover banner updated' : 'Cover banner removed')
        await fetchTempleProfile()
      } else {
        toast.error(res.data.message || 'Could not update banner')
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not update banner')
    } finally {
      setSavingBanner(false)
    }
  }

  const onAvatarImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setUploadingAvatarImage(true)
      const { assetId } = await uploadImageThroughPresign(file, {
        description: `Temple profile avatar (${templeId})`,
      })
      setAvatarAssetDraft(assetId)
      await templeAPI.updateTempleProfileAvatar(templeId, {
        avatarAssetId: assetId,
      })
      toast.success('Photo uploaded and saved to this temple')
      await fetchTempleProfile()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Photo upload failed')
    } finally {
      setUploadingAvatarImage(false)
    }
  }

  const onBannerImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setUploadingBannerImage(true)
      const { assetId } = await uploadImageThroughPresign(file, {
        description: `Temple profile banner (${templeId})`,
      })
      setBannerAssetDraft(assetId)
      await templeAPI.updateTempleProfileBanner(templeId, {
        bannerAssetId: assetId,
      })
      toast.success('Banner uploaded and saved to this temple')
      await fetchTempleProfile()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Banner upload failed')
    } finally {
      setUploadingBannerImage(false)
    }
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
                type="button"
                onClick={beginEditing}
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
          <div className="p-4 sm:p-6 space-y-6 sm:space-y-8">
            {/* Profile photo & cover — dedicated APIs */}
            <section
              className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-saffron-200/80 bg-gradient-to-br from-white via-saffron-50/40 to-maroon-50/30 shadow-xl shadow-saffron-900/[0.06] ring-1 ring-white/60"
              aria-labelledby="edit-media-heading"
            >
              <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-gradient-to-br from-saffron-400/25 to-maroon-500/20 blur-2xl pointer-events-none" />
              <div className="absolute -left-16 bottom-0 h-40 w-40 rounded-full bg-saffron-300/20 blur-2xl pointer-events-none" />

              <div className="relative">
                {(() => {
                  const bannerMatch =
                    bannerAssetDraft.trim() ===
                    (editData.assets?.banner?.assetId ?? '').trim()
                  const bannerPreview = resolveTempleProfileImageUrl(
                    bannerMatch
                      ? editData.assets?.banner
                      : bannerAssetDraft.trim()
                        ? { assetId: bannerAssetDraft.trim() }
                        : undefined,
                    'banner'
                  )
                  const avatarMatch =
                    avatarAssetDraft.trim() ===
                    (editData.assets?.avatar?.assetId ?? '').trim()
                  const avatarPreview = resolveTempleProfileImageUrl(
                    avatarMatch
                      ? editData.assets?.avatar
                      : avatarAssetDraft.trim()
                        ? { assetId: avatarAssetDraft.trim() }
                        : undefined,
                    'avatar'
                  )
                  return (
                    <>
                      <div className="relative aspect-[5/2] min-h-[112px] sm:aspect-[21/9] sm:min-h-[140px] w-full overflow-hidden bg-gradient-to-r from-saffron-600 via-maroon-700 to-saffron-900">
                        {bannerPreview ? (
                          <img
                            src={bannerPreview}
                            alt=""
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        ) : null}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex items-center gap-2 rounded-full bg-black/35 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                          <LayoutTemplate className="h-3.5 w-3.5 opacity-90" aria-hidden />
                          Live preview
                        </div>
                      </div>

                      <div className="relative px-4 pb-5 pt-0 sm:px-6 sm:pb-6 -mt-12 sm:-mt-14 flex flex-col items-center sm:flex-row sm:items-end gap-4 sm:gap-6">
                        <div className="relative shrink-0">
                          <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl bg-white p-1 shadow-2xl shadow-saffron-900/20 ring-4 ring-white">
                            <div className="relative h-full w-full overflow-hidden rounded-xl bg-gradient-to-br from-saffron-100 to-maroon-100">
                              {avatarPreview ? (
                                <img
                                  src={avatarPreview}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-saffron-600/80">
                                  <Building2 className="h-8 w-8 sm:h-9 sm:w-9" aria-hidden />
                                  <span className="text-[10px] font-medium uppercase tracking-wide">
                                    Photo
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="min-w-0 flex-1 text-center sm:pb-1 sm:text-left">
                          <h3
                            id="edit-media-heading"
                            className="text-lg sm:text-xl font-serif font-bold text-saffron-900 tracking-tight"
                          >
                            Profile &amp; cover
                          </h3>
                          <p className="mt-1 text-sm text-saffron-700/90 leading-relaxed max-w-lg mx-auto sm:mx-0">
                            Use media asset IDs from your library. Each saves on its own — you can
                            update text below without losing unsaved image changes.
                          </p>
                        </div>
                      </div>
                    </>
                  )
                })()}
              </div>

              <div className="relative grid gap-4 sm:gap-5 px-4 pb-5 sm:px-6 sm:pb-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-saffron-200/70 bg-white/85 p-4 sm:p-5 backdrop-blur-sm shadow-md">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-saffron-800">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-saffron-500 to-saffron-700 text-white shadow-md">
                        <ImageIcon className="h-4 w-4" aria-hidden />
                      </span>
                      <div>
                        <h4 className="font-semibold text-saffron-900">Profile photo</h4>
                        <p className="text-xs text-saffron-600 mt-0.5">Square works best · ULID</p>
                      </div>
                    </div>
                    <Sparkles className="h-4 w-4 text-saffron-400 shrink-0 mt-1" aria-hidden />
                  </div>
                  <label htmlFor="temple-avatar-asset" className="sr-only">
                    Avatar asset ID
                  </label>
                  <input
                    id="temple-avatar-asset"
                    type="text"
                    value={avatarAssetDraft}
                    onChange={(e) => setAvatarAssetDraft(e.target.value)}
                    placeholder="e.g. 01ARZ3NDEKTSV4RRFFQ69G5FAV"
                    className="divine-input mt-3 w-full font-mono text-sm"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <input
                    ref={avatarFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="sr-only"
                    aria-hidden
                    tabIndex={-1}
                    onChange={onAvatarImageSelected}
                  />
                  <p className="mt-2 text-xs text-saffron-600 leading-snug">
                    Or upload a file — we presign, send to storage, complete the asset, then save this
                    temple&apos;s photo automatically.
                  </p>
                  <button
                    type="button"
                    onClick={() => avatarFileInputRef.current?.click()}
                    disabled={
                      uploadingAvatarImage || savingAvatar || saving
                    }
                    className="mt-2 inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border-2 border-dashed border-saffron-300 bg-saffron-50/80 px-4 py-2.5 text-sm font-semibold text-saffron-800 transition hover:bg-saffron-100 hover:border-saffron-400 disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {uploadingAvatarImage ? (
                      <>
                        <Loader className="h-4 w-4 animate-spin shrink-0" aria-hidden />
                        Uploading…
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 shrink-0" aria-hidden />
                        Upload image
                      </>
                    )}
                  </button>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={handleSaveAvatarOnly}
                      disabled={
                        savingAvatar ||
                        saving ||
                        uploadingAvatarImage
                      }
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-saffron-500 to-saffron-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-saffron-500/25 transition hover:from-saffron-600 hover:to-saffron-700 disabled:opacity-50 disabled:pointer-events-none"
                    >
                      {savingAvatar ? (
                        <Loader className="h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        <Save className="h-4 w-4" aria-hidden />
                      )}
                      Save photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvatarAssetDraft('')}
                      disabled={
                        savingAvatar || saving || uploadingAvatarImage
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-saffron-200 bg-white px-4 py-2.5 text-sm font-semibold text-saffron-800 hover:bg-saffron-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Clear
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-maroon-200/50 bg-white/85 p-4 sm:p-5 backdrop-blur-sm shadow-md">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-maroon-900">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-maroon-600 to-saffron-700 text-white shadow-md">
                        <LayoutTemplate className="h-4 w-4" aria-hidden />
                      </span>
                      <div>
                        <h4 className="font-semibold">Cover banner</h4>
                        <p className="text-xs text-maroon-700/80 mt-0.5">Wide image · ULID</p>
                      </div>
                    </div>
                    <Sparkles className="h-4 w-4 text-maroon-300 shrink-0 mt-1" aria-hidden />
                  </div>
                  <label htmlFor="temple-banner-asset" className="sr-only">
                    Banner asset ID
                  </label>
                  <input
                    id="temple-banner-asset"
                    type="text"
                    value={bannerAssetDraft}
                    onChange={(e) => setBannerAssetDraft(e.target.value)}
                    placeholder="e.g. 01ARZ3NDEKTSV4RRFFQ69G5FAV"
                    className="divine-input mt-3 w-full font-mono text-sm"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <input
                    ref={bannerFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="sr-only"
                    aria-hidden
                    tabIndex={-1}
                    onChange={onBannerImageSelected}
                  />
                  <p className="mt-2 text-xs text-maroon-700/85 leading-snug">
                    Or upload a wide banner image — same flow as photo; asset is saved on this temple
                    when upload finishes.
                  </p>
                  <button
                    type="button"
                    onClick={() => bannerFileInputRef.current?.click()}
                    disabled={
                      uploadingBannerImage || savingBanner || saving
                    }
                    className="mt-2 inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border-2 border-dashed border-maroon-300 bg-maroon-50/40 px-4 py-2.5 text-sm font-semibold text-maroon-900 transition hover:bg-maroon-50 hover:border-maroon-400 disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {uploadingBannerImage ? (
                      <>
                        <Loader className="h-4 w-4 animate-spin shrink-0" aria-hidden />
                        Uploading…
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 shrink-0" aria-hidden />
                        Upload banner
                      </>
                    )}
                  </button>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={handleSaveBannerOnly}
                      disabled={
                        savingBanner ||
                        saving ||
                        uploadingBannerImage
                      }
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-maroon-600 to-saffron-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:from-maroon-700 hover:to-saffron-700 disabled:opacity-50 disabled:pointer-events-none"
                    >
                      {savingBanner ? (
                        <Loader className="h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        <Save className="h-4 w-4" aria-hidden />
                      )}
                      Save banner
                    </button>
                    <button
                      type="button"
                      onClick={() => setBannerAssetDraft('')}
                      disabled={
                        savingBanner || saving || uploadingBannerImage
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-maroon-200 bg-white px-4 py-2.5 text-sm font-semibold text-maroon-900 hover:bg-maroon-50/50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Clear
                    </button>
                  </div>
                </div>
              </div>
            </section>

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
          <div className="p-4 sm:p-6 space-y-6">
            {(() => {
              const bannerDisplayUrl = resolveTempleProfileImageUrl(
                templeData.assets?.banner,
                'banner'
              )
              const avatarDisplayUrl = resolveTempleProfileImageUrl(
                templeData.assets?.avatar,
                'avatar'
              )
              return (
                <div className="overflow-hidden rounded-2xl sm:rounded-3xl border border-saffron-200/80 bg-white shadow-xl shadow-saffron-900/[0.07] ring-1 ring-saffron-100/80">
                  <div className="relative aspect-[5/2] min-h-[120px] sm:aspect-[21/9] sm:min-h-[148px] w-full overflow-hidden bg-gradient-to-r from-saffron-600 via-maroon-700 to-amber-900">
                    {bannerDisplayUrl ? (
                      <img
                        src={bannerDisplayUrl}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-black/10" />
                  </div>
                  <div className="relative px-4 pb-5 pt-0 sm:px-6 sm:pb-6 -mt-14 sm:-mt-16 flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:gap-6">
                    <div className="shrink-0">
                      <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl bg-white p-1 shadow-2xl ring-4 ring-white">
                        <div className="relative h-full w-full overflow-hidden rounded-xl bg-gradient-to-br from-saffron-100 to-maroon-100">
                          {avatarDisplayUrl ? (
                            <img
                              src={avatarDisplayUrl}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center text-saffron-600/75">
                              <Building2 className="h-10 w-10 sm:h-12 sm:w-12" aria-hidden />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 text-center sm:pb-2 sm:text-left">
                      <h3 className="text-2xl sm:text-3xl font-serif font-bold text-saffron-900 tracking-tight">
                        {templeData.names?.en ||
                          templeData.names?.kn ||
                          templeData.names?.hi ||
                          templeId}
                      </h3>
                      {templeData.names && (
                        <div className="mt-1.5 text-saffron-600 text-sm space-y-0.5">
                          {templeData.names.kn && (
                            <p className="truncate">
                              <span className="font-medium text-saffron-700">ಕನ್ನಡ</span>{' '}
                              {templeData.names.kn}
                            </p>
                          )}
                          {templeData.names.hi && (
                            <p className="truncate">
                              <span className="font-medium text-saffron-700">हिंदी</span>{' '}
                              {templeData.names.hi}
                            </p>
                          )}
                        </div>
                      )}
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                        {templeData.verified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                            ✓ Verified
                          </span>
                        )}
                        {templeData.establishment && (
                          <span className="inline-flex items-center rounded-full bg-saffron-100/90 px-3 py-1 text-xs font-medium text-saffron-800 ring-1 ring-saffron-200/80">
                            Est. {templeData.establishment.year ?? '—'}
                            {templeData.establishment.foundedBy
                              ? ` · ${templeData.establishment.foundedBy}`
                              : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })()}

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
