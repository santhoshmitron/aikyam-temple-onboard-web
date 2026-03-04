'use client'

import { useAuth } from '@/lib/auth-context'
import { motion } from 'framer-motion'
import { Bell, User, LogOut, Home, Upload, Settings } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function TempleHeader() {
  const { user, logout } = useAuth()
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="bg-white/90 backdrop-blur-sm border-b border-saffron-200 sticky top-0 z-50"
    >
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center space-x-3">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="om-symbol text-2xl"
            >
              ॐ
            </motion.div>
            <div>
              <h1 className="text-xl font-serif font-bold text-divine">
                Temple Connect
              </h1>
              <p className="text-xs text-saffron-600">
                {user?.templeName || 'Divine Platform'}
              </p>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-6">
            <Link
              href="/dashboard"
              className="flex items-center space-x-2 text-saffron-600 hover:text-saffron-700 transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>
            <Link
              href="/upload"
              className="flex items-center space-x-2 text-saffron-600 hover:text-saffron-700 transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>Upload</span>
            </Link>
            <Link
              href="/profile"
              className="flex items-center space-x-2 text-saffron-600 hover:text-saffron-700 transition-colors"
            >
              <Settings className="w-4 h-4" />
              <span>Profile</span>
            </Link>
          </nav>

          {/* User Actions */}
          <div className="flex items-center space-x-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 text-saffron-600 hover:text-saffron-700 transition-colors"
            >
              <Bell className="w-5 h-5" />
            </motion.button>

            <div className="flex items-center space-x-2">
              <div className="text-right">
                <p className="text-sm font-medium text-saffron-700">
                  {user?.name || 'Priest'}
                </p>
                <p className="text-xs text-saffron-500">
                  {user?.templeName || 'Temple'}
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleLogout}
                className="flex items-center space-x-1 px-3 py-2 text-saffron-600 hover:text-saffron-700 hover:bg-saffron-50 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm">Logout</span>
              </motion.button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden mt-4 pt-4 border-t border-saffron-200">
          <div className="flex justify-around">
            <Link
              href="/dashboard"
              className="flex flex-col items-center space-y-1 text-saffron-600 hover:text-saffron-700 transition-colors"
            >
              <Home className="w-5 h-5" />
              <span className="text-xs">Dashboard</span>
            </Link>
            <Link
              href="/upload"
              className="flex flex-col items-center space-y-1 text-saffron-600 hover:text-saffron-700 transition-colors"
            >
              <Upload className="w-5 h-5" />
              <span className="text-xs">Upload</span>
            </Link>
            <Link
              href="/profile"
              className="flex flex-col items-center space-y-1 text-saffron-600 hover:text-saffron-700 transition-colors"
            >
              <Settings className="w-5 h-5" />
              <span className="text-xs">Profile</span>
            </Link>
          </div>
        </div>
      </div>
    </motion.header>
  )
}
