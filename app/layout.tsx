import type { Metadata } from 'next'
import { Inter, Noto_Serif } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from '@/lib/auth-context'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const notoSerif = Noto_Serif({ subsets: ['latin'], variable: '--font-noto-serif' })

export const metadata: Metadata = {
  title: 'Temple Connect AI - Divine Digital Devotion',
  description: 'A spiritual platform for priests to share temple content and connect with devotees',
  keywords: 'temple, spiritual, priest, devotion, content, upload',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${notoSerif.variable}`}>
      <body className="font-sans">
        <AuthProvider>
          <div className="min-h-screen temple-pattern">
            {children}
          </div>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'linear-gradient(135deg, #fef7ed 0%, #f2730a 100%)',
                color: '#772c00',
                border: '1px solid #f2730a',
                borderRadius: '12px',
                fontFamily: 'Inter, sans-serif',
              },
              success: {
                iconTheme: {
                  primary: '#f2730a',
                  secondary: '#fef7ed',
                },
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  )
}
