import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export function formatRelativeTime(date: string | Date): string {
  const now = new Date()
  const targetDate = new Date(date)
  const diffInSeconds = Math.floor((now.getTime() - targetDate.getTime()) / 1000)
  
  if (diffInSeconds < 60) return 'Just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`
  
  return formatDate(date)
}

export function generateOmAnimation() {
  return {
    animate: {
      rotate: 360,
      scale: [1, 1.1, 1],
    },
    transition: {
      rotate: { duration: 2, repeat: Infinity, ease: "linear" },
      scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
    },
  }
}

export function validatePhoneNumber(phone: string): boolean {
  const phoneRegex = /^[6-9]\d{9}$/
  return phoneRegex.test(phone)
}

export function validateOTP(otp: string): boolean {
  const otpRegex = /^\d{6}$/
  return otpRegex.test(otp)
}

export function getContentTypeIcon(type: string) {
  const icons = {
    PHOTO: '📸',
    VIDEO: '🎥',
    EVENT: '📅',
    ANNOUNCEMENT: '📢',
  }
  return icons[type as keyof typeof icons] || '📄'
}

export function getContentTypeColor(type: string) {
  const colors = {
    PHOTO: 'text-blue-600 bg-blue-100',
    VIDEO: 'text-purple-600 bg-purple-100',
    EVENT: 'text-green-600 bg-green-100',
    ANNOUNCEMENT: 'text-orange-600 bg-orange-100',
  }
  return colors[type as keyof typeof colors] || 'text-gray-600 bg-gray-100'
}
